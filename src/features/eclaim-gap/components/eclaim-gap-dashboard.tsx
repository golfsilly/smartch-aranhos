"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import { PalliativeDateRange } from "@/features/palliative/components/palliative-date-range";
import type { SearchDates } from "@/features/palliative/lib/search-dates";
import type { PalliativeHealthCenterOption } from "@/features/palliative/queries";
import { recordClientAuditEvent } from "@/lib/audit/actions";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Download,
  FileCheck2,
  FileWarning,
  LoaderCircle,
  Phone,
  Printer,
  Scale,
  Search,
  Sparkles,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { searchEclaimGap } from "../actions";
import type {
  EclaimGapData,
  EclaimGapPatientRow,
  EclaimGapPriority,
} from "../types";
import { EclaimGapCharts } from "./eclaim-gap-chart";

const countFormat = new Intl.NumberFormat("th-TH");
const currencyFormat = new Intl.NumberFormat("th-TH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const bahtCompactFormat = new Intl.NumberFormat("th-TH", {
  maximumFractionDigits: 0,
});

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

function getPriorityBadgeClass(priority: EclaimGapPriority): string {
  switch (priority) {
    case "high_uc":
      return "border-destructive/30 bg-destructive/10 text-destructive";
    case "medium_uc":
      return "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300";
    case "other_scheme":
      return "border-primary/20 bg-muted text-muted-foreground";
    case "reimbursed":
      return "border-healthcare/30 bg-healthcare/12 text-healthcare";
  }
}

function subtractDaysIso(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(base.valueOf())) return isoDate;
  return new Date(base.getTime() - days * 86_400_000).toISOString().slice(0, 10);
}

export function EclaimGapDashboard({
  initialData,
  healthCenters,
  today,
  defaultFiscalStart,
}: {
  initialData: EclaimGapData;
  healthCenters: PalliativeHealthCenterOption[];
  today: string;
  defaultFiscalStart: string;
}) {
  const [data, setData] = useState<EclaimGapData>(initialData);
  const [dates, setDates] = useState<SearchDates>({
    startDate: initialData.filters.startDate,
    endDate: initialData.filters.endDate,
  });
  const [healthCenterId, setHealthCenterId] = useState(
    initialData.filters.healthCenterId,
  );
  const [status, setStatus] = useState<"all" | "alive" | "deceased">(
    initialData.filters.status,
  );
  const [pending, startTransition] = useTransition();

  function runSearch(
    nextDates: SearchDates,
    nextHc: string,
    nextStatus: "all" | "alive" | "deceased",
  ) {
    const formData = new FormData();
    formData.set("startDate", nextDates.startDate);
    formData.set("endDate", nextDates.endDate);
    formData.set("healthCenterId", nextHc);
    formData.set("status", nextStatus);

    startTransition(async () => {
      const response = await searchEclaimGap(formData);
      if (response.status === "error") {
        toast.error(response.message);
        return;
      }
      setData(response.data);
      toast.success(
        `วิเคราะห์แล้ว: พบผู้ป่วย Z515 ${countFormat.format(response.data.totalServedPatients)} ราย · ตกหล่น ${countFormat.format(response.data.gapPatients)} ราย`,
      );
    });
  }

  function applyQuickPreset(preset: "month" | "quarter" | "fiscal") {
    let nextDates: SearchDates;
    if (preset === "month") {
      nextDates = { startDate: `${today.slice(0, 8)}01`, endDate: today };
    } else if (preset === "quarter") {
      nextDates = { startDate: subtractDaysIso(today, 90), endDate: today };
    } else {
      nextDates = { startDate: defaultFiscalStart, endDate: today };
    }
    setDates(nextDates);
    runSearch(nextDates, healthCenterId, status);
  }

  function exportCsv(onlyGap: boolean) {
    const targetRows = onlyGap
      ? data.rows.filter((r) => r.claimStatus === "gap")
      : data.rows;

    if (targetRows.length === 0) {
      toast.info("ไม่มีรายการสำหรับส่งออก");
      return;
    }

    const headers = [
      "HN",
      "ชื่อ - สกุล",
      "อายุ (ปี)",
      "เบอร์โทร",
      "สถานะชีวิต",
      "หน่วยบริการ (รพ.สต.)",
      "กลุ่มสิทธิการรักษา",
      "สิทธิ HOSxP",
      "รับบริการล่าสุด",
      "จำนวน Visit Z515",
      "เยี่ยมบ้าน รพ. (ครั้ง)",
      "รหัส Z718",
      "สถานะเบิก E-Claim",
      "ลำดับความสำคัญตรวจสอบ",
      "ยอดตอบกลับสะสม (บาท)",
      "REP ล่าสุด",
      "งวด REP ล่าสุด",
    ];

    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...targetRows.map((row) =>
        [
          row.hn,
          row.fullName,
          row.age ?? "",
          row.phone ? `="${row.phone}"` : "",
          row.deceased ? "เสียชีวิต" : "ยังมีชีวิต",
          row.healthCenter,
          row.coverageGroup,
          row.pttypeName,
          row.lastVisit,
          row.visitCount,
          row.homeVisitCount,
          row.hasZ718 ? "Z718" : "",
          row.claimStatus === "reimbursed"
            ? "ได้รับเงินแล้ว"
            : "ยังไม่พบยอดเบิก (ตกหล่น)",
          row.priorityLabel,
          row.reimbursedAmount,
          row.latestRep ?? "",
          row.latestPeriodLabel ?? "",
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
    link.download = onlyGap
      ? `eclaim-gap-unclaimed-${data.filters.startDate}_${data.filters.endDate}.csv`
      : `eclaim-gap-all-${data.filters.startDate}_${data.filters.endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    void recordClientAuditEvent({
      action: "export_csv",
      resource: "eclaim-gap",
      detail: `ส่งออก E-Claim Gap (${onlyGap ? "เฉพาะเคสตกหล่น" : "ทั้งหมด"} ${targetRows.length} ราย · ${data.filters.startDate} ถึง ${data.filters.endDate})`,
    });
    toast.success(
      `ส่งออก CSV ${onlyGap ? "เฉพาะเคสตกหล่น" : "ทั้งหมด"} (${countFormat.format(targetRows.length)} ราย) แล้ว`,
    );
  }

  const columns = useMemo<DataTableColumnDef<EclaimGapPatientRow>[]>(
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
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(item.hn)}`}
                  className="font-semibold text-foreground hover:text-primary hover:underline"
                >
                  {item.fullName}
                </Link>
                {item.deceased && (
                  <span className="rounded bg-destructive/12 px-1.5 py-0.5 text-[0.625rem] font-semibold text-destructive">
                    เสียชีวิต
                  </span>
                )}
              </div>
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
                {item.hasZ718 && (
                  <span className="rounded border border-accent/25 bg-accent/10 px-1.5 py-0.5 font-semibold text-accent">
                    Z718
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
        cell: ({ row }) => {
          const phone = row.original.phone;
          if (!phone) {
            return <span className="text-xs text-muted-foreground">—</span>;
          }
          return (
            <a
              href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-primary/15 bg-muted/35 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:text-primary tabular-nums"
            >
              <Phone className="size-3 text-primary" aria-hidden="true" />
              {phone}
            </a>
          );
        },
      },
      {
        id: "claimStatus",
        accessorKey: "claimStatus",
        meta: { label: "สถานะเบิก E-Claim" },
        header: ({ column }) => (
          <SortableHeader column={column} label="สถานะเบิก" />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="space-y-1">
              <span
                className={cn(
                  "inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-semibold",
                  getPriorityBadgeClass(item.priority),
                )}
              >
                {item.claimStatus === "reimbursed" ? (
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                ) : (
                  <FileWarning className="size-3.5" aria-hidden="true" />
                )}
                {item.priorityLabel}
              </span>
              {item.latestRep && (
                <p className="text-[0.6875rem] text-muted-foreground tabular-nums">
                  REP {item.latestRep}
                  {item.latestPeriodLabel ? ` · ${item.latestPeriodLabel}` : ""}
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: "coverageGroup",
        accessorKey: "coverageGroup",
        meta: { label: "สิทธิการรักษา" },
        header: ({ column }) => (
          <SortableHeader column={column} label="สิทธิการรักษา" />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => (
          <div className="max-w-44 space-y-0.5">
            <p className="truncate text-xs font-semibold text-foreground">
              {row.original.coverageGroup}
            </p>
            <p className="truncate text-[0.6875rem] text-muted-foreground">
              {row.original.pttypeName}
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
          <span className="text-xs font-medium text-foreground">
            {row.original.healthCenter}
          </span>
        ),
      },
      {
        id: "lastVisit",
        accessorKey: "lastVisit",
        meta: { label: "รับบริการล่าสุด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รับบริการล่าสุด" />
        ),
        cell: ({ row }) => (
          <div className="whitespace-nowrap text-xs tabular-nums">
            <p className="font-medium text-foreground">
              {formatBuddhistDate(row.original.lastVisit)}
            </p>
            <p className="text-[0.6875rem] text-muted-foreground">
              Z515 {countFormat.format(row.original.visitCount)} ครั้ง
            </p>
          </div>
        ),
      },
      {
        id: "homeVisitCount",
        accessorKey: "homeVisitCount",
        meta: { label: "เยี่ยมบ้าน (ครั้ง)", align: "center" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="เยี่ยมบ้าน"
            align="center"
          />
        ),
        cell: ({ row }) => (
          <div className="text-center">
            <span
              className={cn(
                "inline-flex min-w-10 justify-center rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums",
                row.original.homeVisitCount > 0
                  ? "bg-accent/12 text-accent"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {countFormat.format(row.original.homeVisitCount)}
            </span>
          </div>
        ),
      },
      {
        id: "reimbursedAmount",
        accessorKey: "reimbursedAmount",
        meta: { label: "ยอดตอบกลับ (บาท)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="ยอดชดเชย (บาท)"
            align="right"
          />
        ),
        cell: ({ row }) =>
          row.original.reimbursedAmount > 0 ? (
            <span className="block text-right text-xs font-bold text-healthcare tabular-nums">
              ฿{currencyFormat.format(row.original.reimbursedAmount)}
            </span>
          ) : (
            <span className="block text-right text-xs font-semibold text-destructive tabular-nums">
              ฿0.00
            </span>
          ),
      },
      {
        id: "deceasedLabel",
        accessorFn: (row) => (row.deceased ? "เสียชีวิต" : "ยังมีชีวิต"),
        meta: { label: "สถานะชีวิต" },
        header: "สถานะชีวิต",
        filterFn: "equalsString",
      },
      {
        id: "actions",
        meta: { label: "จัดการ", align: "right" },
        header: () => <span className="block text-right">เครื่องมือ</span>,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1.5">
            <Link
              href={`/patient-emr/home-visit-sheet?hn=${encodeURIComponent(row.original.hn)}`}
              className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border border-primary/20 bg-primary/6 px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/14"
              title="พิมพ์ใบส่งต่อเยี่ยมบ้าน"
            >
              <Printer className="size-3.5" aria-hidden="true" />
              ใบส่งต่อ
            </Link>
          </div>
        ),
      },
    ],
    [],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(() => {
    const healthCenterOptions = Array.from(
      new Set(data.rows.map((r) => r.healthCenter)),
    )
      .sort(compareAsc)
      .map((name) => ({ value: name, label: name }));

    const coverageOptions = Array.from(
      new Set(data.rows.map((r) => r.coverageGroup)),
    )
      .sort(compareAsc)
      .map((name) => ({ value: name, label: name }));

    return [
      {
        columnId: "claimStatus",
        label: "สถานะเบิก",
        options: [
          { value: "gap", label: "ตกหล่น / ยังไม่พบยอดเบิก" },
          { value: "reimbursed", label: "ได้รับเงินแล้ว (REP)" },
        ],
      },
      {
        columnId: "coverageGroup",
        label: "สิทธิการรักษา",
        options: coverageOptions,
      },
      {
        columnId: "healthCenter",
        label: "หน่วยบริการ",
        options: healthCenterOptions,
      },
      {
        columnId: "deceasedLabel",
        label: "สถานะชีวิต",
        options: [
          { value: "ยังมีชีวิต", label: "ยังมีชีวิต" },
          { value: "เสียชีวิต", label: "เสียชีวิต" },
        ],
      },
    ];
  }, [data.rows]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-primary/15 bg-card p-5 shadow-xs">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
            <Scale className="size-5.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                วิเคราะห์เคสตกหล่นส่งเบิก E-Claim (Gap Analysis)
              </h1>
              <span className="rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">
                HOSxP Z515 ↔ rcmdb.repeclaim
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              เทียบรายชื่อผู้ป่วยประคับประคอง (Z515) ที่รับบริการใน HOSxP กับยอดตอบกลับที่ได้รับเงินแล้วในระบบ RCM เพื่อค้นหาเคสตกหล่นและเพิ่มรายได้ชดเชยของโรงพยาบาล
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => exportCsv(false)}
            disabled={data.rows.length === 0}
            className="h-9 gap-1.5 rounded-xl"
          >
            <Download className="size-4" aria-hidden="true" />
            ส่งออกทั้งหมด CSV
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => exportCsv(true)}
            disabled={data.gapPatients === 0}
            className="h-9 gap-1.5 rounded-xl"
          >
            <FileWarning className="size-4" aria-hidden="true" />
            ส่งออกเฉพาะเคสตกหล่น ({countFormat.format(data.gapPatients)})
          </Button>
        </div>
      </header>

      {!data.rcmConnected && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              ไม่สามารถเชื่อมต่อฐานข้อมูล RCM (`rcmdb.repeclaim`) ได้ในขณะนี้
            </p>
            <p className="text-xs opacity-90">
              {data.rcmError ||
                "ระบบแสดงรายชื่อผู้ป่วย Z515 จาก HOSxP เท่านั้น กรุณาตรวจสอบการตั้งค่าฐานข้อมูล RCM ที่เมนูจัดการฐานข้อมูล"}
            </p>
          </div>
        </div>
      )}

      {/* Search Filters */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          runSearch(dates, healthCenterId, status);
        }}
        className="space-y-4 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-muted-foreground">
            เลือกช่วงเวลาด่วน:
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => applyQuickPreset("month")}
              className="h-8 rounded-lg px-2.5 text-xs"
            >
              เดือนนี้
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => applyQuickPreset("quarter")}
              className="h-8 rounded-lg px-2.5 text-xs"
            >
              90 วันล่าสุด
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => applyQuickPreset("fiscal")}
              className="h-8 rounded-lg px-2.5 text-xs"
            >
              ปีงบประมาณปัจจุบัน
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <PalliativeDateRange
              dates={dates}
              today={today}
              maxDate={today}
              onChange={setDates}
            />
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <label
              htmlFor="gap-health-center"
              className="block text-sm font-medium"
            >
              หน่วยบริการ (รพ.สต.)
            </label>
            <select
              id="gap-health-center"
              value={healthCenterId}
              onChange={(e) => setHealthCenterId(e.target.value)}
              className="h-11 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
            >
              <option value="all">ทุกหน่วยบริการ</option>
              {healthCenters.map((hc) => (
                <option key={hc.id} value={hc.id}>
                  {hc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label htmlFor="gap-status" className="block text-sm font-medium">
              สถานะชีวิต
            </label>
            <select
              id="gap-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "all" | "alive" | "deceased")
              }
              className="h-11 w-full rounded-xl border border-primary/15 bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
            >
              <option value="all">ทั้งหมด</option>
              <option value="alive">ยังมีชีวิต</option>
              <option value="deceased">เสียชีวิต</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <Button
              type="submit"
              disabled={pending}
              className="h-11 w-full gap-2 rounded-xl"
            >
              {pending ? (
                <LoaderCircle
                  className="size-4 motion-safe:animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Search className="size-4" aria-hidden="true" />
              )}
              {pending ? "กำลังเทียบ..." : "วิเคราะห์ข้อมูล"}
            </Button>
          </div>
        </div>
      </form>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <UsersRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              ผู้ป่วย Z515 ใน HOSxP
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
              {countFormat.format(data.totalServedPatients)}
              <span className="ms-1 text-xs font-normal text-muted-foreground">
                ราย
              </span>
            </p>
            <p className="text-[0.6875rem] text-muted-foreground">
              {formatBuddhistDate(data.filters.startDate)} –{" "}
              {formatBuddhistDate(data.filters.endDate)}
            </p>
          </div>
        </article>

        <article className="flex items-center gap-3.5 rounded-2xl border border-healthcare/20 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
            <FileCheck2 className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              ได้รับเงินแล้ว (พบใน REP)
            </p>
            <p className="mt-0.5 text-2xl font-bold text-healthcare tabular-nums">
              {countFormat.format(data.reimbursedPatients)}
              <span className="ms-1.5 text-xs font-semibold text-healthcare">
                ({data.reimbursementRate.toFixed(1)}%)
              </span>
            </p>
            <p className="text-[0.6875rem] text-muted-foreground tabular-nums">
              ยอดรับรวม ฿{bahtCompactFormat.format(data.totalReimbursedAmount)}
            </p>
          </div>
        </article>

        <article className="flex items-center gap-3.5 rounded-2xl border border-destructive/25 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive">
            <FileWarning className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              เคสตกหล่น / ยังไม่พบยอดเบิก
            </p>
            <p className="mt-0.5 text-2xl font-bold text-destructive tabular-nums">
              {countFormat.format(data.gapPatients)}
              <span className="ms-1 text-xs font-normal text-muted-foreground">
                ราย
              </span>
            </p>
            <p className="text-[0.6875rem] font-medium text-destructive tabular-nums">
              เฉพาะสิทธิบัตรทอง (UCS): {countFormat.format(data.ucGapPatients)} ราย
            </p>
          </div>
        </article>

        <article className="flex items-center gap-3.5 rounded-2xl border border-amber-500/25 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-500/12 text-amber-700 dark:text-amber-300">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              ประมาณการรายได้ที่อาจติดตามได้ (UC)
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
              ฿{bahtCompactFormat.format(data.estimatedUcGapBaht)}
            </p>
            <p className="text-[0.6875rem] text-muted-foreground tabular-nums">
              เฉลี่ย ฿{bahtCompactFormat.format(data.averagePerReimbursed)} / รายที่ได้รับเงิน
            </p>
          </div>
        </article>
      </div>

      {/* Charts */}
      <EclaimGapCharts
        byHealthCenter={data.byHealthCenter}
        byCoverage={data.byCoverage}
      />

      {/* DataTable */}
      <section aria-labelledby="eclaim-gap-table-title" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="eclaim-gap-table-title"
              className="text-base font-bold tracking-tight text-foreground"
            >
              รายชื่อผู้ป่วยเทียบสิทธิ์และสถานะการเบิก E-Claim
            </h2>
            <p className="text-xs text-muted-foreground">
              เรียงเคสสิทธิบัตรทองที่ตกหล่นขึ้นก่อนอัตโนมัติ — คลิกที่ชื่อ/HN เพื่อเปิดเวชระเบียน EMR หรือกดพิมพ์ใบส่งต่อเยี่ยมบ้าน
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-primary tabular-nums">
            <Banknote className="size-3.5" aria-hidden="true" />
            ยอดรับชดเชยในกลุ่มนี้ ฿{currencyFormat.format(data.totalReimbursedAmount)}
          </span>
        </div>

        <DataTable
          columns={columns}
          data={data.rows}
          defaultPageSize={10}
          initialColumnVisibility={{ deceasedLabel: false }}
          searchPlaceholder="ค้นหา HN, ชื่อผู้ป่วย, เบอร์โทร, รพ.สต., สิทธิ หรือ REP..."
          facetFilters={facetFilters}
          emptyTitle="ไม่พบผู้ป่วย Z515 ตามเงื่อนไขที่เลือก"
          emptyDescription="ลองขยายช่วงวันที่รับบริการหรือเลือกหน่วยบริการเป็น 'ทุกหน่วยบริการ'"
          footerContent={
            <tr>
              <td colSpan={9} className="px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    รวมทั้งหมด{" "}
                    <strong className="text-foreground tabular-nums">
                      {countFormat.format(data.totalServedPatients)}
                    </strong>{" "}
                    ราย · ได้รับเงินแล้ว{" "}
                    <strong className="text-healthcare tabular-nums">
                      {countFormat.format(data.reimbursedPatients)}
                    </strong>{" "}
                    ราย · ยังไม่พบยอดเบิก{" "}
                    <strong className="text-destructive tabular-nums">
                      {countFormat.format(data.gapPatients)}
                    </strong>{" "}
                    ราย
                  </span>
                  <span className="font-bold text-healthcare tabular-nums">
                    ยอดชดเชยรวม ฿{currencyFormat.format(data.totalReimbursedAmount)}
                  </span>
                </div>
              </td>
            </tr>
          }
        />
      </section>
    </section>
  );
}
