"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import type { PalliativeHealthCenterOption } from "@/features/palliative/queries";
import { recordClientAuditEvent } from "@/lib/audit/actions";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  AlertOctagon,
  BellRing,
  CalendarX2,
  Download,
  Flame,
  House,
  LoaderCircle,
  Phone,
  Printer,
  Search,
  Stethoscope,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  queryMissedAppointmentsAction,
  queryOverdueHomeVisitsAction,
} from "../actions";
import {
  OVERDUE_REGISTRY_OPTIONS,
  type ActionPriority,
  type MissedAppointmentData,
  type MissedAppointmentRow,
  type OverdueHomeVisitData,
  type OverdueHomeVisitRow,
  type OverdueRegistryKey,
} from "../types";
import { ActionQueueHealthCenterChart } from "./action-queue-chart";

const countFormat = new Intl.NumberFormat("th-TH");

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function compareAsc(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function getPriorityStyle(priority: ActionPriority): string {
  switch (priority) {
    case "critical":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    case "high":
      return "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300";
    case "medium":
      return "border-accent/25 bg-accent/10 text-accent";
  }
}

export function ActionQueueDashboard({
  initialOverdue,
  initialMissed,
  healthCenters,
}: {
  initialOverdue: OverdueHomeVisitData;
  initialMissed: MissedAppointmentData;
  healthCenters: PalliativeHealthCenterOption[];
}) {
  const [activeTab, setActiveTab] = useState<"overdue" | "oapp">("overdue");

  // Overdue home visit state
  const [overdueData, setOverdueData] =
    useState<OverdueHomeVisitData>(initialOverdue);
  const [registry, setRegistry] = useState<OverdueRegistryKey>(
    initialOverdue.filters.registry,
  );
  const [overdueDays, setOverdueDays] = useState<30 | 60 | 90>(
    initialOverdue.filters.overdueDays,
  );
  const [lookbackDays, setLookbackDays] = useState<180 | 365>(
    initialOverdue.filters.lookbackDays,
  );
  const [overdueHc, setOverdueHc] = useState(
    initialOverdue.filters.healthCenterId,
  );
  const [overduePending, startOverdueTransition] = useTransition();

  // Missed appointments (oapp) state
  const [missedData, setMissedData] =
    useState<MissedAppointmentData>(initialMissed);
  const [oappLookback, setOappLookback] = useState<7 | 14 | 30 | 60>(
    initialMissed.filters.lookbackDays,
  );
  const [oappScope, setOappScope] = useState<"registries" | "all">(
    initialMissed.filters.scope,
  );
  const [oappHc, setOappHc] = useState(initialMissed.filters.healthCenterId);
  const [oappPending, startOappTransition] = useTransition();

  function runOverdueSearch() {
    startOverdueTransition(async () => {
      const response = await queryOverdueHomeVisitsAction({
        registry,
        overdueDays,
        lookbackDays,
        healthCenterId: overdueHc,
      });
      if (response.status === "error") {
        toast.error(response.message);
        return;
      }
      setOverdueData(response.data);
      toast.success(
        `อัปเดตคิวขาดเยี่ยมบ้านแล้ว พบ ${countFormat.format(response.data.totalOverdue)} ราย`,
      );
    });
  }

  function runOappSearch() {
    startOappTransition(async () => {
      const response = await queryMissedAppointmentsAction({
        lookbackDays: oappLookback,
        scope: oappScope,
        healthCenterId: oappHc,
      });
      if (response.status === "error") {
        toast.error(response.message);
        return;
      }
      setMissedData(response.data);
      toast.success(
        `อัปเดตคิวผู้ป่วยขาดนัด (oapp) แล้ว พบ ${countFormat.format(response.data.totalDefaulters)} ราย`,
      );
    });
  }

  function exportOverdueCsv() {
    if (overdueData.rows.length === 0) {
      toast.info("ไม่มีรายการผู้ป่วยขาดเยี่ยมสำหรับส่งออก");
      return;
    }
    const headers = [
      "HN",
      "ชื่อ - สกุล",
      "อายุ (ปี)",
      "เบอร์โทร",
      "หน่วยบริการ (รพ.สต.)",
      "ตำบล/อำเภอ",
      "รหัสโรคหลัก (PDX)",
      "รับบริการล่าสุด",
      "เยี่ยมบ้านสะสม (ครั้ง)",
      "เยี่ยมบ้านล่าสุด",
      "ขาดเยี่ยม (วัน)",
      "Pain Score ล่าสุด",
      "ระดับความเร่งด่วน",
      "เหตุผลติดตาม",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...overdueData.rows.map((r) =>
        [
          r.hn,
          r.fullName,
          r.age ?? "",
          r.phone ? `="${r.phone}"` : "",
          r.healthCenter,
          r.area ?? "",
          r.pdx ?? "",
          r.lastVisit,
          r.homeVisitCount,
          r.lastHomeVisitDate ?? "ยังไม่เคยเยี่ยม",
          r.daysSinceLastHomeVisit ?? "ยังไม่เคยเยี่ยม",
          r.latestPainScore !== null ? `${r.latestPainScore}/10` : "",
          r.priorityLabel,
          r.reasonText,
        ]
          .map(escapeCsvCell)
          .join(","),
      ),
    ];

    const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `action-queue-overdue-${overdueData.filters.registry}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    void recordClientAuditEvent({
      action: "export_csv",
      resource: "action-queue",
      detail: `ส่งออกคิวขาดเยี่ยมบ้าน (${overdueData.filters.registry} · ${overdueData.rows.length} ราย)`,
    });
    toast.success("ส่งออกไฟล์ CSV คิวผู้ป่วยขาดเยี่ยมบ้านแล้ว");
  }

  function exportOappCsv() {
    if (missedData.rows.length === 0) {
      toast.info("ไม่มีรายการผู้ป่วยขาดนัดสำหรับส่งออก");
      return;
    }
    const headers = [
      "HN",
      "ชื่อ - สกุล",
      "อายุ (ปี)",
      "เบอร์โทร",
      "หน่วยบริการ (รพ.สต.)",
      "กลุ่มโรค",
      "วันนัดหมาย",
      "เวลานัด",
      "ขาดนัด (วัน)",
      "คลินิก/แผนก",
      "แพทย์ผู้นัด",
      "สาเหตุนัด",
      "หมายเหตุ",
      "ระดับความเร่งด่วน",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...missedData.rows.map((r) =>
        [
          r.hn,
          r.fullName,
          r.age ?? "",
          r.phone ? `="${r.phone}"` : "",
          r.healthCenter,
          r.registryHint ?? "",
          r.nextDate,
          r.nextTime ?? "",
          r.daysOverdue,
          r.clinicName,
          r.doctorName ?? "",
          r.appCause ?? "",
          r.note ?? "",
          r.priorityLabel,
        ]
          .map(escapeCsvCell)
          .join(","),
      ),
    ];

    const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `action-queue-missed-appointments-${missedData.filters.lookbackDays}d.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    void recordClientAuditEvent({
      action: "export_csv",
      resource: "action-queue",
      detail: `ส่งออกคิวขาดนัด oapp (${missedData.rows.length} ราย)`,
    });
    toast.success("ส่งออกไฟล์ CSV คิวผู้ป่วยขาดนัด (oapp) แล้ว");
  }

  const overdueColumns = useMemo<DataTableColumnDef<OverdueHomeVisitRow>[]>(
    () => [
      {
        id: "patient",
        accessorFn: (row) => `${row.fullName} ${row.hn} ${row.phone ?? ""}`,
        meta: { label: "ผู้ป่วย / HN" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย / HN" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-44 space-y-1">
              <Link
                href={`/patient-emr?q=${encodeURIComponent(item.hn)}`}
                className="font-semibold text-foreground hover:text-primary hover:underline"
              >
                {item.fullName}
              </Link>
              <div className="flex flex-wrap items-center gap-1.5 text-[0.7rem]">
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(item.hn)}`}
                  className="rounded border border-primary/20 bg-primary/8 px-1.5 py-0.5 font-semibold text-primary hover:bg-primary/15 tabular-nums"
                >
                  HN {item.hn}
                </Link>
                {item.age !== null && (
                  <span className="text-muted-foreground tabular-nums">
                    {item.age} ปี
                  </span>
                )}
                {item.pdx && (
                  <span className="rounded bg-muted px-1.5 py-0.5 font-medium text-muted-foreground">
                    {item.pdx}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "phone",
        accessorKey: "phone",
        meta: { label: "เบอร์โทร" },
        header: "เบอร์โทร",
        cell: ({ row }) =>
          row.original.phone ? (
            <a
              href={`tel:${row.original.phone.replace(/[^0-9+]/g, "")}`}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-primary/15 bg-muted/35 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:text-primary tabular-nums"
            >
              <Phone className="size-3 text-primary" aria-hidden="true" />
              {row.original.phone}
            </a>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        id: "priority",
        accessorKey: "priority",
        meta: { label: "ความเร่งด่วน" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ความเร่งด่วน" />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="space-y-1">
            <span
              className={cn(
                "inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-semibold",
                getPriorityStyle(row.original.priority),
              )}
            >
              {row.original.latestPainScore !== null &&
              row.original.latestPainScore >= 7 ? (
                <Flame className="size-3.5" aria-hidden="true" />
              ) : (
                <AlertOctagon className="size-3.5" aria-hidden="true" />
              )}
              {row.original.priorityLabel}
            </span>
            <p className="text-[0.6875rem] text-muted-foreground">
              {row.original.reasonText}
            </p>
          </div>
        ),
      },
      {
        id: "healthCenter",
        accessorKey: "healthCenter",
        meta: { label: "หน่วยบริการ (รพ.สต.)" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รพ.สต." />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="max-w-44 space-y-0.5">
            <p className="truncate text-xs font-semibold text-foreground">
              {row.original.healthCenter}
            </p>
            {row.original.area && (
              <p className="truncate text-[0.6875rem] text-muted-foreground">
                {row.original.area}
              </p>
            )}
          </div>
        ),
      },
      {
        id: "lastHomeVisitDate",
        accessorFn: (row) => row.daysSinceLastHomeVisit ?? 99999,
        meta: { label: "เยี่ยมบ้านล่าสุด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="เยี่ยมบ้านล่าสุด" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          if (!item.lastHomeVisitDate) {
            return (
              <span className="inline-flex rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-semibold text-destructive">
                ยังไม่เคยเยี่ยม
              </span>
            );
          }
          return (
            <div className="whitespace-nowrap text-xs tabular-nums">
              <p className="font-medium text-foreground">
                {formatBuddhistDate(item.lastHomeVisitDate)}
              </p>
              <p className="text-[0.6875rem] text-muted-foreground">
                ผ่านมาแล้ว {countFormat.format(item.daysSinceLastHomeVisit ?? 0)}{" "}
                วัน ({item.homeVisitCount} ครั้ง)
              </p>
            </div>
          );
        },
      },
      {
        id: "lastVisit",
        accessorKey: "lastVisit",
        meta: { label: "มารพ. ล่าสุด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="มารพ. ล่าสุด" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground tabular-nums">
            {formatBuddhistDate(row.original.lastVisit)}
          </span>
        ),
      },
      {
        id: "actions",
        meta: { label: "ใบส่งต่อ", align: "right" },
        header: () => <span className="block text-right">ส่งต่อเยี่ยมบ้าน</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Link
              href={`/patient-emr/home-visit-sheet?hn=${encodeURIComponent(row.original.hn)}`}
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-primary/20 bg-primary/8 px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <Printer className="size-3.5" aria-hidden="true" />
              พิมพ์ใบส่งต่อ
            </Link>
          </div>
        ),
      },
    ],
    [],
  );

  const oappColumns = useMemo<DataTableColumnDef<MissedAppointmentRow>[]>(
    () => [
      {
        id: "patient",
        accessorFn: (row) => `${row.fullName} ${row.hn} ${row.phone ?? ""}`,
        meta: { label: "ผู้ป่วย / HN" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย / HN" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-44 space-y-1">
              <Link
                href={`/patient-emr?q=${encodeURIComponent(item.hn)}`}
                className="font-semibold text-foreground hover:text-primary hover:underline"
              >
                {item.fullName}
              </Link>
              <div className="flex flex-wrap items-center gap-1.5 text-[0.7rem]">
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(item.hn)}`}
                  className="rounded border border-primary/20 bg-primary/8 px-1.5 py-0.5 font-semibold text-primary hover:bg-primary/15 tabular-nums"
                >
                  HN {item.hn}
                </Link>
                {item.age !== null && (
                  <span className="text-muted-foreground tabular-nums">
                    {item.age} ปี
                  </span>
                )}
                {item.registryHint && (
                  <span className="rounded border border-secondary/25 bg-secondary/10 px-1.5 py-0.5 font-semibold text-secondary">
                    {item.registryHint}
                  </span>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: "phone",
        accessorKey: "phone",
        meta: { label: "เบอร์โทร" },
        header: "เบอร์โทร",
        cell: ({ row }) =>
          row.original.phone ? (
            <a
              href={`tel:${row.original.phone.replace(/[^0-9+]/g, "")}`}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-primary/15 bg-muted/35 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:text-primary tabular-nums"
            >
              <Phone className="size-3 text-primary" aria-hidden="true" />
              {row.original.phone}
            </a>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        id: "priority",
        accessorKey: "priority",
        meta: { label: "ความเร่งด่วน" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ความเร่งด่วน" />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-semibold",
              getPriorityStyle(row.original.priority),
            )}
          >
            <CalendarX2 className="size-3.5" aria-hidden="true" />
            {row.original.priorityLabel}
          </span>
        ),
      },
      {
        id: "nextDate",
        accessorKey: "daysOverdue",
        meta: { label: "วันนัด / ขาดนัด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="วันนัด / ขาดนัด" />
        ),
        cell: ({ row }) => (
          <div className="whitespace-nowrap text-xs tabular-nums">
            <p className="font-semibold text-foreground">
              {formatBuddhistDate(row.original.nextDate)}
              {row.original.nextTime ? ` · ${row.original.nextTime.slice(0, 5)}` : ""}
            </p>
            <p className="font-semibold text-destructive">
              ขาดนัดแล้ว {countFormat.format(row.original.daysOverdue)} วัน
            </p>
          </div>
        ),
      },
      {
        id: "clinicName",
        accessorKey: "clinicName",
        meta: { label: "คลินิก / แพทย์" },
        header: ({ column }) => (
          <SortableHeader column={column} label="คลินิก / แพทย์" />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="max-w-44 space-y-0.5">
            <p className="truncate text-xs font-semibold text-foreground">
              {row.original.clinicName}
            </p>
            {row.original.doctorName && (
              <p className="truncate text-[0.6875rem] text-muted-foreground">
                {row.original.doctorName}
              </p>
            )}
          </div>
        ),
      },
      {
        id: "healthCenter",
        accessorKey: "healthCenter",
        meta: { label: "หน่วยบริการ (รพ.สต.)" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รพ.สต." />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => (
          <span className="text-xs font-medium text-foreground">
            {row.original.healthCenter}
          </span>
        ),
      },
      {
        id: "appCause",
        accessorFn: (row) => `${row.appCause ?? ""} ${row.note ?? ""}`.trim(),
        meta: { label: "เหตุผลนัด / หมายเหตุ" },
        header: "เหตุผลนัด",
        cell: ({ row }) => (
          <p className="max-w-44 wrap-break-word text-xs text-muted-foreground">
            {row.original.appCause || row.original.note || "—"}
          </p>
        ),
      },
      {
        id: "actions",
        meta: { label: "ใบส่งต่อ", align: "right" },
        header: () => <span className="block text-right">ส่งต่อเยี่ยมบ้าน</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Link
              href={`/patient-emr/home-visit-sheet?hn=${encodeURIComponent(row.original.hn)}`}
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-primary/20 bg-primary/8 px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <Printer className="size-3.5" aria-hidden="true" />
              พิมพ์ใบส่งต่อ
            </Link>
          </div>
        ),
      },
    ],
    [],
  );

  const overdueFacets = useMemo<DataTableFacetFilter[]>(() => {
    const hcOptions = Array.from(
      new Set(overdueData.rows.map((r) => r.healthCenter)),
    )
      .sort(compareAsc)
      .map((name) => ({ value: name, label: name }));

    return [
      {
        columnId: "priority",
        label: "ความเร่งด่วน",
        options: [
          { value: "critical", label: "เร่งด่วนมาก" },
          { value: "high", label: "ควรติดตามเร่งด่วน" },
          { value: "medium", label: "ถึงกำหนดเยี่ยมซ้ำ" },
        ],
      },
      {
        columnId: "healthCenter",
        label: "รพ.สต.",
        options: hcOptions,
      },
    ];
  }, [overdueData.rows]);

  const oappFacets = useMemo<DataTableFacetFilter[]>(() => {
    const hcOptions = Array.from(
      new Set(missedData.rows.map((r) => r.healthCenter)),
    )
      .sort(compareAsc)
      .map((name) => ({ value: name, label: name }));

    const clinicOptions = Array.from(
      new Set(missedData.rows.map((r) => r.clinicName)),
    )
      .sort(compareAsc)
      .map((name) => ({ value: name, label: name }));

    return [
      {
        columnId: "priority",
        label: "ความเร่งด่วน",
        options: [
          { value: "critical", label: "เร่งด่วนมาก / เกิน 14 วัน" },
          { value: "high", label: "ควรโทรติดตาม (7–13 วัน)" },
          { value: "medium", label: "เพิ่งขาดนัด (1–6 วัน)" },
        ],
      },
      { columnId: "clinicName", label: "คลินิก", options: clinicOptions },
      { columnId: "healthCenter", label: "รพ.สต.", options: hcOptions },
    ];
  }, [missedData.rows]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-primary/15 bg-card p-5 shadow-xs">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
            <BellRing className="size-5.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                คิวติดตามผู้ป่วยขาดเยี่ยมบ้าน / ขาดนัด (Action Queue)
              </h1>
              <span className="rounded-md border border-destructive/25 bg-destructive/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-destructive">
                Active Case Management
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              คัดกรองผู้ป่วยที่ยังมีชีวิตซึ่งขาดการเยี่ยมบ้าน, มีอาการปวดรุนแรง (Pain ≥ 7) หรือขาดนัดหมายคลินิก (`oapp`) เพื่อโทรติดตามและพิมพ์ใบส่งต่อให้ รพ.สต. ได้ทันที
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={activeTab === "overdue" ? exportOverdueCsv : exportOappCsv}
          className="h-9 gap-1.5 rounded-xl"
        >
          <Download className="size-4" aria-hidden="true" />
          ส่งออกคิวติดตาม CSV
        </Button>
      </header>

      {/* Tab Switcher */}
      <div
        role="tablist"
        aria-label="เลือกประเภทคิวติดตามผู้ป่วย"
        className="grid gap-2 sm:grid-cols-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overdue"}
          onClick={() => setActiveTab("overdue")}
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border p-4 text-start transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
            activeTab === "overdue"
              ? "border-primary/35 bg-primary/8 shadow-xs"
              : "border-primary/12 bg-card hover:border-primary/25",
          )}
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-xl",
                activeTab === "overdue"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-primary",
              )}
            >
              <House className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">
                1. ผู้ป่วยขาดเยี่ยมบ้าน &amp; กลุ่มเสี่ยงสูง
              </p>
              <p className="text-xs text-muted-foreground">
                ยังไม่เคยเยี่ยม, ขาดเยี่ยมเกินกำหนด หรือ Pain Score ≥ 7
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-destructive/12 px-2.5 py-1 text-xs font-bold text-destructive tabular-nums">
            {countFormat.format(overdueData.totalOverdue)} ราย
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "oapp"}
          onClick={() => setActiveTab("oapp")}
          className={cn(
            "flex items-center justify-between gap-3 rounded-2xl border p-4 text-start transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring",
            activeTab === "oapp"
              ? "border-primary/35 bg-primary/8 shadow-xs"
              : "border-primary/12 bg-card hover:border-primary/25",
          )}
        >
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-xl",
                activeTab === "oapp"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-primary",
              )}
            >
              <CalendarX2 className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-foreground">
                2. ผู้ป่วยขาดนัดคลินิก (HOSxP oapp)
              </p>
              <p className="text-xs text-muted-foreground">
                เลยวันนัดหมายและยังไม่พบการมารับบริการใน HOSxP
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 tabular-nums">
            {countFormat.format(missedData.totalDefaulters)} ราย
          </span>
        </button>
      </div>

      {activeTab === "overdue" ? (
        <div className="space-y-5">
          {/* Overdue Filter Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runOverdueSearch();
            }}
            className="grid gap-3 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs md:grid-cols-12 md:items-end"
          >
            <div className="space-y-1.5 md:col-span-4">
              <label
                htmlFor="aq-registry"
                className="block text-xs font-semibold text-muted-foreground"
              >
                กลุ่มทะเบียนผู้ป่วย
              </label>
              <select
                id="aq-registry"
                value={registry}
                onChange={(e) =>
                  setRegistry(e.target.value as OverdueRegistryKey)
                }
                className="h-10 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
              >
                {OVERDUE_REGISTRY_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label} ({opt.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label
                htmlFor="aq-overdue-days"
                className="block text-xs font-semibold text-muted-foreground"
              >
                เกณฑ์ขาดเยี่ยม
              </label>
              <select
                id="aq-overdue-days"
                value={overdueDays}
                onChange={(e) =>
                  setOverdueDays(Number(e.target.value) as 30 | 60 | 90)
                }
                className="h-10 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
              >
                <option value={30}>เกิน 30 วัน / ไม่เคยเยี่ยม</option>
                <option value={60}>เกิน 60 วัน / ไม่เคยเยี่ยม</option>
                <option value={90}>เกิน 90 วัน / ไม่เคยเยี่ยม</option>
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label
                htmlFor="aq-lookback"
                className="block text-xs font-semibold text-muted-foreground"
              >
                รับบริการย้อนหลัง
              </label>
              <select
                id="aq-lookback"
                value={lookbackDays}
                onChange={(e) =>
                  setLookbackDays(Number(e.target.value) as 180 | 365)
                }
                className="h-10 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
              >
                <option value={180}>6 เดือนล่าสุด (180 วัน)</option>
                <option value={365}>1 ปีล่าสุด (365 วัน)</option>
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <label
                htmlFor="aq-hc"
                className="block text-xs font-semibold text-muted-foreground"
              >
                หน่วยบริการ (รพ.สต.)
              </label>
              <select
                id="aq-hc"
                value={overdueHc}
                onChange={(e) => setOverdueHc(e.target.value)}
                className="h-10 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
              >
                <option value="all">ทุกหน่วยบริการ</option>
                {healthCenters.map((hc) => (
                  <option key={hc.id} value={hc.id}>
                    {hc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <Button
                type="submit"
                disabled={overduePending}
                className="h-10 w-full gap-1.5 rounded-xl"
              >
                {overduePending ? (
                  <LoaderCircle
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Search className="size-4" aria-hidden="true" />
                )}
                ดึงคิวติดตาม
              </Button>
            </div>
          </form>

          {/* KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <UsersRound className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  คิวต้องติดตามทั้งหมด
                </p>
                <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
                  {countFormat.format(overdueData.totalOverdue)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  มีเบอร์โทรติดต่อได้{" "}
                  {countFormat.format(overdueData.withPhoneCount)} ราย
                </p>
              </div>
            </article>

            <article className="flex items-center gap-3.5 rounded-2xl border border-destructive/25 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                <AlertOctagon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  เคสเร่งด่วนมาก (Critical)
                </p>
                <p className="mt-0.5 text-2xl font-bold text-destructive tabular-nums">
                  {countFormat.format(overdueData.criticalCount)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  ควรโทรประสาน รพ.สต. ภายในสัปดาห์นี้
                </p>
              </div>
            </article>

            <article className="flex items-center gap-3.5 rounded-2xl border border-amber-500/25 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300">
                <House className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  ยังไม่เคยเยี่ยมบ้านเลย
                </p>
                <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
                  {countFormat.format(overdueData.neverVisitedCount)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  ยังไม่พบประวัติเยี่ยมบ้านใน HOSxP
                </p>
              </div>
            </article>

            <article className="flex items-center gap-3.5 rounded-2xl border border-destructive/20 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                <Flame className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  แจ้งเตือน Pain Score ≥ 7
                </p>
                <p className="mt-0.5 text-2xl font-bold text-destructive tabular-nums">
                  {countFormat.format(overdueData.highPainCount)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  พบอาการปวดรุนแรงจากการคัดกรองล่าสุด
                </p>
              </div>
            </article>
          </div>

          <ActionQueueHealthCenterChart
            title="ภาระงานติดตามเยี่ยมบ้านแยกตามหน่วยบริการ (รพ.สต.)"
            subtitle="แบ่งสีตามระดับความเร่งด่วน เพื่อช่วยวางแผนออกเยี่ยมบ้านร่วมกับ รพ.สต."
            buckets={overdueData.byHealthCenter}
          />

          <DataTable
            columns={overdueColumns}
            data={overdueData.rows}
            defaultPageSize={10}
            searchPlaceholder="ค้นหา HN, ชื่อผู้ป่วย, เบอร์โทร หรือ รพ.สต...."
            facetFilters={overdueFacets}
            emptyTitle="ไม่พบผู้ป่วยขาดเยี่ยมบ้านตามเกณฑ์ที่เลือก"
            emptyDescription="ผู้ป่วยทุกรายในกลุ่มนี้ได้รับการเยี่ยมบ้านภายในกำหนดแล้ว"
          />
        </div>
      ) : (
        <div className="space-y-5">
          {/* OAPP Filter Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runOappSearch();
            }}
            className="grid gap-3 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs md:grid-cols-12 md:items-end"
          >
            <div className="space-y-1.5 md:col-span-4">
              <label
                htmlFor="oapp-scope"
                className="block text-xs font-semibold text-muted-foreground"
              >
                กลุ่มผู้ป่วยเป้าหมาย
              </label>
              <select
                id="oapp-scope"
                value={oappScope}
                onChange={(e) =>
                  setOappScope(e.target.value as "registries" | "all")
                }
                className="h-10 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
              >
                <option value="registries">
                  เฉพาะผู้ป่วยในกลุ่มโรคเป้าหมาย SmartCH (Z515/C/I60/I20/J44/N185/F)
                </option>
                <option value="all">ผู้ป่วยขาดนัดทั้งหมดทุกคลินิก (HOSxP)</option>
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <label
                htmlFor="oapp-lookback"
                className="block text-xs font-semibold text-muted-foreground"
              >
                ช่วงวันนัดที่เลยกำหนด
              </label>
              <select
                id="oapp-lookback"
                value={oappLookback}
                onChange={(e) =>
                  setOappLookback(Number(e.target.value) as 7 | 14 | 30 | 60)
                }
                className="h-10 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
              >
                <option value={7}>ขาดนัดย้อนหลัง 7 วันล่าสุด</option>
                <option value={14}>ขาดนัดย้อนหลัง 14 วันล่าสุด</option>
                <option value={30}>ขาดนัดย้อนหลัง 30 วันล่าสุด</option>
                <option value={60}>ขาดนัดย้อนหลัง 60 วันล่าสุด</option>
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-3">
              <label
                htmlFor="oapp-hc"
                className="block text-xs font-semibold text-muted-foreground"
              >
                หน่วยบริการ (รพ.สต.)
              </label>
              <select
                id="oapp-hc"
                value={oappHc}
                onChange={(e) => setOappHc(e.target.value)}
                className="h-10 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
              >
                <option value="all">ทุกหน่วยบริการ</option>
                {healthCenters.map((hc) => (
                  <option key={hc.id} value={hc.id}>
                    {hc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <Button
                type="submit"
                disabled={oappPending}
                className="h-10 w-full gap-1.5 rounded-xl"
              >
                {oappPending ? (
                  <LoaderCircle
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Search className="size-4" aria-hidden="true" />
                )}
                ดึงคิวขาดนัด
              </Button>
            </div>
          </form>

          {/* OAPP KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <CalendarX2 className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  ผู้ป่วยขาดนัดทั้งหมด
                </p>
                <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
                  {countFormat.format(missedData.totalDefaulters)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  ย้อนหลัง {missedData.filters.lookbackDays} วัน (ไม่พบ visit หลังนัด)
                </p>
              </div>
            </article>

            <article className="flex items-center gap-3.5 rounded-2xl border border-destructive/25 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
                <AlertOctagon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  เคสเร่งด่วนมาก
                </p>
                <p className="mt-0.5 text-2xl font-bold text-destructive tabular-nums">
                  {countFormat.format(missedData.criticalCount)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  ขาดนัด ≥ 14 วัน หรือ Palliative/มะเร็ง/Stroke
                </p>
              </div>
            </article>

            <article className="flex items-center gap-3.5 rounded-2xl border border-healthcare/20 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
                <Phone className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  พร้อมโทรติดตามทันที
                </p>
                <p className="mt-0.5 text-2xl font-bold text-healthcare tabular-nums">
                  {countFormat.format(missedData.withPhoneCount)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  มีหมายเลขโทรศัพท์บันทึกใน HOSxP
                </p>
              </div>
            </article>

            <article className="flex items-center gap-3.5 rounded-2xl border border-accent/20 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
                <Stethoscope className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  จำนวนคลินิกที่เกี่ยวข้อง
                </p>
                <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
                  {countFormat.format(missedData.uniqueClinicsCount)}
                </p>
                <p className="text-[0.6875rem] text-muted-foreground">
                  ขาดนัดเกิน 14 วัน:{" "}
                  {countFormat.format(missedData.overdueOver14DaysCount)} ราย
                </p>
              </div>
            </article>
          </div>

          <ActionQueueHealthCenterChart
            title="จำนวนผู้ป่วยขาดนัด (oapp) แยกตามหน่วยบริการ (รพ.สต.)"
            subtitle="ช่วยส่งต่อรายชื่อผู้ป่วยขาดนัดให้ทีมเยี่ยมบ้านชุมชนช่วยติดตามกลับมารับยาต่อเนื่อง"
            buckets={missedData.byHealthCenter}
          />

          <DataTable
            columns={oappColumns}
            data={missedData.rows}
            defaultPageSize={10}
            searchPlaceholder="ค้นหา HN, ชื่อผู้ป่วย, เบอร์โทร, คลินิก, แพทย์ หรือ รพ.สต...."
            facetFilters={oappFacets}
            emptyTitle="ไม่พบผู้ป่วยขาดนัดในช่วงวันที่ที่เลือก"
            emptyDescription="ลองขยายช่วงวันนัดย้อนหลังหรือเปลี่ยนกลุ่มเป้าหมายเป็นทุกคลินิก"
          />
        </div>
      )}
    </section>
  );
}
