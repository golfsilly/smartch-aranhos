"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import { roleLabels } from "@/features/profile/profile-data";
import { recordClientAuditEvent } from "@/lib/audit/actions";
import { cn } from "@/lib/utils";
import {
  Activity,
  AlertTriangle,
  Download,
  FileHeart,
  FileOutput,
  FileSearch,
  House,
  Printer,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { toast } from "sonner";
import type { AccessAuditAction } from "../../../../prisma/generated/enums";
import {
  AUDIT_ACTION_LABELS,
  type AccessAuditRow,
  type AdminAuditDashboardData,
} from "../types";
import { AdminAuditTrendChart } from "./admin-audit-chart";

const numberFormat = new Intl.NumberFormat("th-TH");

const dateTimeFormat = new Intl.DateTimeFormat("th-TH", {
  timeZone: "Asia/Bangkok",
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function formatThaiDateTime(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.valueOf())) return iso;
  return dateTimeFormat.format(date);
}

function getActionBadgeStyle(action: AccessAuditAction): string {
  switch (action) {
    case "emr_view":
      return "border-primary/25 bg-primary/10 text-primary";
    case "emr_search":
      return "border-secondary/25 bg-secondary/10 text-secondary";
    case "home_visit_view":
      return "border-accent/25 bg-accent/10 text-accent";
    case "home_visit_print":
      return "border-healthcare/25 bg-healthcare/10 text-healthcare";
    case "export_csv":
      return "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300";
    case "eclaim_gap_view":
    case "action_queue_view":
      return "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300";
  }
}

function getActionIcon(action: AccessAuditAction) {
  switch (action) {
    case "emr_view":
      return FileHeart;
    case "emr_search":
      return FileSearch;
    case "home_visit_view":
      return House;
    case "home_visit_print":
      return Printer;
    case "export_csv":
      return FileOutput;
    default:
      return Activity;
  }
}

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

export function AdminAuditDashboard({
  data,
}: {
  data: AdminAuditDashboardData;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();

  function handleExportCsv() {
    const headers = [
      "วันเวลา (UTC+7)",
      "ประเภทเหตุการณ์",
      "โมดูล",
      "HN เป้าหมาย",
      "ชื่อผู้ป่วย / รายการ",
      "ผู้เข้าถึง",
      "บทบาท",
      "รายละเอียด",
      "IP Address",
    ];
    const lines = [
      headers.map(escapeCsvCell).join(","),
      ...data.rows.map((row) =>
        [
          formatThaiDateTime(row.createdAt),
          row.actionLabel,
          row.resourceLabel,
          row.targetHn ?? "",
          row.targetLabel ?? "",
          row.actorName,
          roleLabels[row.actorRole] ?? row.actorRole,
          row.detail ?? "",
          row.ipAddress ?? "",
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
    link.download = "smartch-pdpa-audit-log.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    void recordClientAuditEvent({
      action: "export_csv",
      resource: "admin-audit",
      detail: `ส่งออกรายงาน PDPA/HA Audit Log (${data.rows.length} รายการ)`,
    });
    toast.success("ส่งออกไฟล์ CSV ประวัติการเข้าถึงข้อมูล (PDPA/HA) แล้ว");
  }

  const columns = useMemo<DataTableColumnDef<AccessAuditRow>[]>(
    () => [
      {
        id: "createdAt",
        accessorKey: "createdAt",
        meta: { label: "วัน-เวลา" },
        header: ({ column }) => (
          <SortableHeader column={column} label="วัน-เวลา" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs font-medium text-foreground tabular-nums">
            {formatThaiDateTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: "action",
        accessorKey: "action",
        meta: { label: "ประเภทเหตุการณ์" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ประเภทเหตุการณ์" />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => {
          const Icon = getActionIcon(row.original.action);
          return (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-0.5 text-xs font-semibold",
                getActionBadgeStyle(row.original.action),
              )}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {row.original.actionLabel}
            </span>
          );
        },
      },
      {
        id: "resourceLabel",
        accessorKey: "resourceLabel",
        meta: { label: "โมดูล" },
        header: ({ column }) => (
          <SortableHeader column={column} label="โมดูล" />
        ),
        filterFn: "equalsString",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs font-medium text-muted-foreground">
            {row.original.resourceLabel}
          </span>
        ),
      },
      {
        id: "target",
        accessorFn: (row) =>
          `${row.targetHn ?? ""} ${row.targetLabel ?? ""}`.trim(),
        meta: { label: "ผู้ป่วย / HN" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย / HN" />
        ),
        cell: ({ row }) => {
          const { targetHn, targetLabel } = row.original;
          if (!targetHn && !targetLabel) {
            return <span className="text-xs text-muted-foreground">—</span>;
          }
          return (
            <div className="min-w-36 space-y-0.5">
              {targetHn && (
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(targetHn)}`}
                  className="inline-flex rounded-md border border-primary/20 bg-primary/8 px-1.5 py-0.5 text-[0.7rem] font-semibold text-primary hover:bg-primary/15 tabular-nums"
                >
                  HN {targetHn}
                </Link>
              )}
              {targetLabel && (
                <p className="truncate text-xs font-medium text-foreground">
                  {targetLabel}
                </p>
              )}
            </div>
          );
        },
      },
      {
        id: "actorName",
        accessorKey: "actorName",
        meta: { label: "ผู้เข้าถึง" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้เข้าถึง" />
        ),
        cell: ({ row }) => (
          <div className="min-w-32 space-y-0.5">
            <p className="text-xs font-semibold text-foreground">
              {row.original.actorName}
            </p>
            <p className="text-[0.6875rem] text-muted-foreground">
              {roleLabels[row.original.actorRole] ?? row.original.actorRole}
            </p>
          </div>
        ),
      },
      {
        id: "actorRole",
        accessorKey: "actorRole",
        meta: { label: "บทบาท" },
        header: "บทบาท",
        filterFn: "equalsString",
        cell: ({ row }) => (
          <span className="inline-flex rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
            {roleLabels[row.original.actorRole] ?? row.original.actorRole}
          </span>
        ),
      },
      {
        id: "detail",
        accessorKey: "detail",
        meta: { label: "รายละเอียด" },
        header: "รายละเอียด",
        cell: ({ row }) => (
          <p className="max-w-xs wrap-break-word text-xs text-muted-foreground">
            {row.original.detail || "—"}
          </p>
        ),
      },
      {
        id: "ipAddress",
        accessorKey: "ipAddress",
        meta: { label: "IP Address" },
        header: "IP",
        cell: ({ row }) => (
          <span className="whitespace-nowrap font-mono text-[0.7rem] text-muted-foreground tabular-nums">
            {row.original.ipAddress || "—"}
          </span>
        ),
      },
    ],
    [],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(() => {
    const actions = (Object.keys(AUDIT_ACTION_LABELS) as AccessAuditAction[]).map(
      (action) => ({
        value: action,
        label: AUDIT_ACTION_LABELS[action],
      }),
    );
    const resources = Array.from(
      new Set(data.rows.map((row) => row.resourceLabel)),
    )
      .sort(compareAsc)
      .map((label) => ({ value: label, label }));

    const roles = (["admin", "doctor", "nurse", "user"] as const).map(
      (role) => ({
        value: role,
        label: roleLabels[role],
      }),
    );

    return [
      { columnId: "action", label: "ประเภทเหตุการณ์", options: actions },
      { columnId: "resourceLabel", label: "โมดูล", options: resources },
      { columnId: "actorRole", label: "บทบาท", options: roles },
    ];
  }, [data.rows]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-primary/15 bg-card p-5 shadow-xs">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
            <ShieldCheck className="size-5.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
                บันทึกการเข้าถึงข้อมูลเวชระเบียน (PDPA / HA Audit Log)
              </h1>
              <span className="rounded-md border border-healthcare/25 bg-healthcare/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-healthcare">
                แยกเก็บใน Auth DB เท่านั้น
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              ตรวจสอบย้อนหลังการเปิดดูเวชระเบียนผู้ป่วย (EMR), ประวัติเยี่ยมบ้าน, การพิมพ์ใบส่งต่อ และการส่งออกไฟล์ CSV พร้อมระบุตัวตนผู้ใช้งานและ IP Address
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={refreshing}
            onClick={() => {
              startRefresh(() => {
                router.refresh();
                toast.info("รีเฟรชข้อมูล Audit Log แล้ว");
              });
            }}
            className="h-9 gap-1.5 rounded-xl"
          >
            <RefreshCw
              className={cn("size-4", refreshing && "motion-safe:animate-spin")}
              aria-hidden="true"
            />
            รีเฟรช
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={!data.storageReady || data.rows.length === 0}
            onClick={handleExportCsv}
            className="h-9 gap-1.5 rounded-xl"
          >
            <Download className="size-4" aria-hidden="true" />
            ส่งออก CSV (PDPA/HA)
          </Button>
        </div>
      </header>

      {!data.storageReady && (
        <div
          role="alert"
          className="flex flex-wrap items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-950 dark:text-amber-200"
        >
          <AlertTriangle
            className="mt-0.5 size-5 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold">
              ยังไม่ได้สร้างตาราง AccessAuditLog ในฐานข้อมูล Auth (`smartch_auth`)
            </p>
            <p className="text-xs leading-relaxed opacity-90">
              กรุณารันคำสั่ง{" "}
              <code className="rounded bg-amber-950/10 px-1.5 py-0.5 font-mono font-semibold">
                pnpm auth:migrate
              </code>{" "}
              เพื่อเปิดใช้งานระบบบันทึกประวัติการเข้าถึงข้อมูลตามมาตรฐาน PDPA / HA (ไม่มีผลกระทบต่อฐานข้อมูล HOSxP)
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Activity className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              เหตุการณ์ทั้งหมด (30 วัน)
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
              {numberFormat.format(data.totalEvents30d)}
            </p>
            <p className="text-[0.6875rem] text-muted-foreground">
              บุคลากรที่เข้าใช้งาน {numberFormat.format(data.activeStaff30d)} คน
            </p>
          </div>
        </article>

        <article className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary/12 text-secondary">
            <FileHeart className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              เปิดดูเวชระเบียน EMR
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
              {numberFormat.format(data.emrViews30d)}
            </p>
            <p className="text-[0.6875rem] text-muted-foreground">
              ครั้งในช่วง 30 วันล่าสุด
            </p>
          </div>
        </article>

        <article className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
            <UsersRound className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              ผู้ป่วยที่ถูกเข้าถึง (ไม่ซ้ำ HN)
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
              {numberFormat.format(data.uniqueHns30d)}
            </p>
            <p className="text-[0.6875rem] text-muted-foreground">
              รายในช่วง 30 วันล่าสุด
            </p>
          </div>
        </article>

        <article className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
            <FileOutput className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              ส่งออก CSV / พิมพ์ใบส่งต่อ
            </p>
            <p className="mt-0.5 text-2xl font-bold text-foreground tabular-nums">
              {numberFormat.format(data.exportsAndPrints30d)}
            </p>
            <p className="text-[0.6875rem] text-muted-foreground">
              เฝ้าระวังการนำข้อมูลออกนอกระบบ
            </p>
          </div>
        </article>
      </div>

      {/* Analytics Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <AdminAuditTrendChart data={data.dailyTrend} />
        </div>

        <div className="rounded-2xl border border-primary/12 bg-card p-4 shadow-xs sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-foreground sm:text-base">
                บุคลากรที่เข้าถึงข้อมูลสูงสุด (30 วัน)
              </h3>
              <p className="text-xs text-muted-foreground">
                ตรวจสอบปริมาณการเข้าถึงเพื่อเฝ้าระวังความผิดปกติ
              </p>
            </div>
            <UserCheck className="size-4 text-primary" aria-hidden="true" />
          </div>

          {data.topActors.length === 0 ? (
            <p className="py-12 text-center text-xs text-muted-foreground">
              ยังไม่มีข้อมูลบุคลากรในช่วง 30 วัน
            </p>
          ) : (
            <ul className="space-y-2.5">
              {data.topActors.map((actor, index) => (
                <li
                  key={actor.actorId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-primary/8 bg-muted/25 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary tabular-nums">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {actor.actorName}
                      </p>
                      <p className="text-[0.6875rem] text-muted-foreground">
                        {roleLabels[actor.actorRole]} ·{" "}
                        {numberFormat.format(actor.uniqueHns)} HN
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md bg-card px-2 py-0.5 text-xs font-bold text-primary tabular-nums shadow-2xs">
                    {numberFormat.format(actor.totalEvents)} ครั้ง
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Audit Table */}
      <section aria-labelledby="audit-log-table-title" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="audit-log-table-title"
              className="text-base font-bold tracking-tight text-foreground"
            >
              รายการบันทึกการเข้าถึงล่าสุด (สูงสุด 500 รายการ)
            </h2>
            <p className="text-xs text-muted-foreground">
              สามารถค้นหาด้วย HN, ชื่อผู้ป่วย, ชื่อบุคลากร, IP Address หรือกรองตามประเภทเหตุการณ์และโมดูล
            </p>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={data.rows}
          defaultPageSize={10}
          initialColumnVisibility={{ actorRole: false }}
          searchPlaceholder="ค้นหา HN, ชื่อผู้ป่วย, ผู้ใช้งาน, IP หรือรายละเอียด..."
          facetFilters={facetFilters}
          emptyTitle="ยังไม่มีบันทึกการเข้าถึงข้อมูล"
          emptyDescription="เมื่อมีการเปิดดูเวชระเบียน EMR, ประวัติเยี่ยมบ้าน, พิมพ์ใบส่งต่อ หรือส่งออก CSV รายการจะปรากฏที่นี่"
        />
      </section>
    </section>
  );
}
