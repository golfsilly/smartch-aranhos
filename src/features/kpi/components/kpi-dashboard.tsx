"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { PalliativeDateRange } from "@/features/palliative/components/palliative-date-range";
import type { RegistryHealthCenterOption } from "@/features/registry/queries";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Tabs } from "@base-ui/react/tabs";
import {
  ArrowUpRight,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  ClipboardCheck,
  Download,
  House,
  ListFilter,
  Printer,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Search,
  Target,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState, useMemo, useState } from "react";
import { toast } from "sonner";
import { loadKpiDashboard } from "../actions";
import type { KpiPeriodPresets } from "../fiscal-year";
import type {
  KpiCohortRow,
  KpiDashboardData,
  KpiIndicator,
  KpiMonthlyPoint,
  KpiRpstRow,
  KpiStatus,
} from "../types";
import { KpiMonthlyTrendChart, KpiRpstCoverageChart } from "./kpi-charts";
import { KpiDetailDialog } from "./kpi-detail-dialog";

const inputClass =
  "h-13 w-full min-w-0 rounded-xl border border-primary/15 bg-card px-3 text-base outline-none transition-colors hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 sm:text-sm";

const tabClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 border-b-2 border-transparent px-3.5 py-2.5 text-xs font-semibold text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-active:border-primary data-active:text-primary sm:px-4 sm:text-sm";

const numberFormat = new Intl.NumberFormat("th-TH");

type KpiViewState = {
  data: KpiDashboardData | null;
  error?: string;
  lastSubmission?: FormData;
};

type RpstTableRow = KpiRpstRow & { targetStatus: KpiStatus };
type CtPttypeRow = KpiDashboardData["ctSummary"]["byPttype"][number];

async function submitKpi(
  previous: KpiViewState,
  submission: FormData,
): Promise<KpiViewState> {
  const isForceRefresh = submission.get("forceRefresh") === "1";
  try {
    const response = await loadKpiDashboard(submission);
    if (response.status === "success") {
      if (isForceRefresh) {
        toast.success("อัปเดตข้อมูล KPI ล่าสุดจาก HOSxP เรียบร้อยแล้ว");
      }
      return { data: response.data };
    }
    toast.error(response.message);
    return {
      data: previous.data,
      error: response.message,
      lastSubmission: submission,
    };
  } catch {
    const message = "การคำนวณ KPI ขัดข้อง กรุณาลองอีกครั้ง";
    toast.error(message);
    return {
      data: previous.data,
      error: message,
      lastSubmission: submission,
    };
  }
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function exportKpiCsv(data: KpiDashboardData) {
  const headers = [
    "รหัส KPI",
    "หมวดหมู่",
    "ชื่อตัวชี้วัด",
    "ตัวตั้ง",
    "หน่วยตัวตั้ง",
    "ตัวหาร",
    "หน่วยตัวหาร",
    "ผลงาน (%)",
    "เป้าหมาย (%)",
    "สถานะ",
  ];

  const statusText: Record<KpiStatus, string> = {
    pass: "ผ่านเกณฑ์",
    below: "ต่ำกว่าเกณฑ์",
    monitor: "ติดตามผล",
  };

  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...data.indicators.map((item) =>
      [
        item.code,
        item.category,
        item.title,
        item.numerator,
        item.numeratorLabel,
        item.denominator,
        item.denominatorLabel,
        item.rate !== null ? item.rate.toFixed(1) : "-",
        item.targetPercent !== null ? item.targetPercent : "-",
        statusText[item.status],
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
  link.download = `smartch-kpi-${data.filters.startDate}-to-${data.filters.endDate}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast.success("ส่งออกไฟล์ CSV รายงาน KPI เรียบร้อยแล้ว");
}

function StatusPill({ status }: { status: KpiStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        status === "pass" && "bg-healthcare/12 text-healthcare",
        status === "below" && "bg-amber-500/15 text-amber-800",
        status === "monitor" && "bg-muted text-muted-foreground",
      )}
    >
      {status === "pass"
        ? "ผ่านเกณฑ์"
        : status === "below"
          ? "ต่ำกว่าเกณฑ์"
          : "ติดตามผล"}
    </span>
  );
}

function KpiPendingSkeleton() {
  return (
    <div className="space-y-5" role="status">
      <span className="sr-only">กำลังคำนวณรายงาน KPI จาก HOSxP</span>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-center gap-3.5 rounded-2xl border border-primary/10 bg-card p-4"
          >
            <Skeleton className="size-11 rounded-xl bg-primary/10" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-24 bg-primary/15" />
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-2xl border border-primary/10 bg-card p-5">
        <Skeleton className="h-10 w-96 max-w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

function IndicatorTable({ data }: { data: KpiDashboardData }) {
  const [selectedIndicator, setSelectedIndicator] =
    useState<KpiIndicator | null>(null);

  const columns = useMemo<DataTableColumnDef<KpiIndicator>[]>(
    () => [
      {
        accessorKey: "code",
        meta: { label: "รหัส KPI" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รหัส KPI" />
        ),
        cell: ({ row }) => (
          <span className="inline-flex rounded-md border border-primary/20 bg-primary/8 px-2 py-0.5 text-xs font-bold text-primary tabular-nums">
            {row.original.code}
          </span>
        ),
      },
      {
        accessorKey: "category",
        filterFn: "equalsString",
        meta: { label: "หมวดหมู่" },
        header: ({ column }) => (
          <SortableHeader column={column} label="หมวดหมู่" />
        ),
        cell: ({ row }) => (
          <span className="inline-flex rounded-lg bg-muted/65 px-2 py-1 text-xs font-medium text-muted-foreground">
            {row.original.category}
          </span>
        ),
      },
      {
        accessorKey: "title",
        meta: { label: "ตัวชี้วัด (KPI)" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ตัวชี้วัด (KPI)" />
        ),
        cell: ({ row }) => (
          <div className="min-w-[16rem]">
            <p className="font-semibold text-foreground">
              {row.original.title}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {row.original.description}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "numerator",
        meta: { label: "ตัวตั้ง / ตัวหาร", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="ตัวตั้ง / ตัวหาร"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <div className="whitespace-nowrap tabular-nums">
            <p className="font-semibold text-foreground">
              {numberFormat.format(row.original.numerator)}{" "}
              <span className="font-normal text-muted-foreground">
                / {numberFormat.format(row.original.denominator)}
              </span>
            </p>
            <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
              {row.original.numeratorLabel} / {row.original.denominatorLabel}
            </p>
          </div>
        ),
      },
      {
        id: "rate",
        accessorFn: (row) => row.rate ?? -1,
        meta: { label: "ผลงานเทียบเป้าหมาย" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผลงานเทียบเป้าหมาย" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          const barWidth =
            item.rate !== null ? Math.min(100, Math.max(0, item.rate)) : 0;
          return item.rate !== null ? (
            <div className="min-w-[9rem] space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                <span className="font-bold text-foreground">
                  {item.rate.toFixed(1)}%
                </span>
                {item.targetPercent !== null && (
                  <span className="text-muted-foreground">
                    เป้า ≥ {item.targetPercent}%
                  </span>
                )}
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  style={{ width: `${barWidth}%` }}
                  className={cn(
                    "h-full rounded-full transition-all",
                    item.status === "pass"
                      ? "bg-healthcare"
                      : item.status === "below"
                        ? "bg-amber-500"
                        : "bg-primary",
                  )}
                />
              </div>
            </div>
          ) : (
            <span className="text-xs font-semibold text-primary tabular-nums">
              {numberFormat.format(item.numerator)} {item.unit}
            </span>
          );
        },
      },
      {
        accessorKey: "status",
        filterFn: "equalsString",
        meta: { label: "สถานะ", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="สถานะ" align="center" />
        ),
        cell: ({ row }) => <StatusPill status={row.original.status} />,
      },
      {
        id: "actions",
        enableSorting: false,
        enableHiding: false,
        meta: { label: "เปิดดู", align: "right" },
        header: "เปิดดู",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setSelectedIndicator(row.original)}
            className="inline-flex items-center gap-1 rounded-lg border border-primary/15 bg-background px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-muted"
          >
            รายละเอียด
          </button>
        ),
      },
    ],
    [],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(() => {
    const categories = Array.from(
      new Set(data.indicators.map((item) => item.category)),
    );
    return [
      {
        columnId: "category",
        label: "หมวดหมู่",
        options: categories.map((cat) => ({ label: cat, value: cat })),
      },
      {
        columnId: "status",
        label: "สถานะ",
        options: [
          { label: "ผ่านเกณฑ์", value: "pass" },
          { label: "ต่ำกว่าเกณฑ์", value: "below" },
          { label: "ติดตามผล", value: "monitor" },
        ],
      },
    ];
  }, [data.indicators]);

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground sm:text-sm">
        ช่วงข้อมูล {formatBuddhistDate(data.filters.startDate)} –{" "}
        {formatBuddhistDate(data.filters.endDate)} · ตัวชี้วัดทั้งหมด{" "}
        {data.indicators.length} รายการ
      </p>

      <DataTable
        columns={columns}
        data={data.indicators}
        defaultPageSize={10}
        initialColumnVisibility={{ category: false }}
        minTableWidthClass="min-w-[62rem]"
        searchPlaceholder="ค้นหารหัส KPI, ชื่อตัวชี้วัด หรือรหัสโรค…"
        facetFilters={facetFilters}
        toolbarActions={
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => exportKpiCsv(data)}
              className="h-10 gap-1.5 rounded-xl border-primary/15 bg-card px-3 text-xs"
            >
              <Download aria-hidden="true" className="size-3.5 text-primary" />
              CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="h-10 gap-1.5 rounded-xl border-primary/15 bg-card px-3 text-xs"
            >
              <Printer aria-hidden="true" className="size-3.5 text-primary" />
              พิมพ์
            </Button>
          </div>
        }
      />
      <KpiDetailDialog
        indicator={selectedIndicator}
        data={data}
        onClose={() => setSelectedIndicator(null)}
      />
    </div>
  );
}

function MonthlyDataTable({ rows }: { rows: KpiMonthlyPoint[] }) {
  const columns = useMemo<DataTableColumnDef<KpiMonthlyPoint>[]>(
    () => [
      {
        accessorKey: "monthKey",
        meta: { label: "เดือน" },
        header: ({ column }) => (
          <SortableHeader column={column} label="เดือน" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.label}
          </span>
        ),
      },
      {
        accessorKey: "targetPatients",
        meta: { label: "ผู้ป่วยเป้าหมาย (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="ผู้ป่วยเป้าหมาย (ราย)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {numberFormat.format(row.original.targetPatients)}
          </span>
        ),
      },
      {
        accessorKey: "visitedPatients",
        meta: { label: "เยี่ยมบ้านแล้ว (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="เยี่ยมบ้านแล้ว (ราย)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-healthcare tabular-nums">
            {numberFormat.format(row.original.visitedPatients)}
          </span>
        ),
      },
      {
        accessorKey: "coverageRate",
        meta: { label: "ความครอบคลุม (%)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="ความครอบคลุม (%)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-primary tabular-nums">
            {row.original.coverageRate.toFixed(1)}%
          </span>
        ),
      },
      {
        accessorKey: "homeVisits",
        meta: { label: "จำนวนครั้งเยี่ยม (ครั้ง)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="จำนวนครั้งเยี่ยม (ครั้ง)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {numberFormat.format(row.original.homeVisits)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={rows}
      defaultPageSize={10}
      minTableWidthClass="min-w-[36rem]"
      searchPlaceholder="ค้นหาเดือน…"
    />
  );
}

function RpstScorecardTable({ rows }: { rows: KpiRpstRow[] }) {
  const tableRows = useMemo<RpstTableRow[]>(
    () =>
      rows.map((row) => ({
        ...row,
        targetStatus:
          row.targetPatients === 0
            ? "monitor"
            : row.coverageRate >= 70
              ? "pass"
              : "below",
      })),
    [rows],
  );

  const columns = useMemo<DataTableColumnDef<RpstTableRow>[]>(
    () => [
      {
        accessorKey: "name",
        meta: { label: "หน่วยบริการ (รพ.สต.)" },
        header: ({ column }) => (
          <SortableHeader column={column} label="หน่วยบริการ (รพ.สต.)" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.name}
          </span>
        ),
      },
      {
        accessorKey: "targetPatients",
        meta: { label: "ผู้ป่วยเป้าหมาย (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="ผู้ป่วยเป้าหมาย (ราย)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {numberFormat.format(row.original.targetPatients)}
          </span>
        ),
      },
      {
        accessorKey: "visitedPatients",
        meta: { label: "เยี่ยมแล้ว (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="เยี่ยมแล้ว (ราย)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-healthcare tabular-nums">
            {numberFormat.format(row.original.visitedPatients)}
          </span>
        ),
      },
      {
        accessorKey: "coverageRate",
        meta: { label: "ความครอบคลุม (%)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="ความครอบคลุม (%)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-primary tabular-nums">
            {row.original.coverageRate.toFixed(1)}%
          </span>
        ),
      },
      {
        accessorKey: "homeVisits",
        meta: { label: "เยี่ยมบ้าน (ครั้ง)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="เยี่ยมบ้าน (ครั้ง)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {numberFormat.format(row.original.homeVisits)}
          </span>
        ),
      },
      {
        accessorKey: "targetStatus",
        filterFn: "equalsString",
        meta: { label: "เทียบเป้า 70%", align: "center" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="เทียบเป้า 70%"
            align="center"
          />
        ),
        cell: ({ row }) => <StatusPill status={row.original.targetStatus} />,
      },
    ],
    [],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(
    () => [
      {
        columnId: "targetStatus",
        label: "เทียบเป้า 70%",
        options: [
          { label: "ผ่านเกณฑ์", value: "pass" },
          { label: "ต่ำกว่าเกณฑ์", value: "below" },
        ],
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={tableRows}
      defaultPageSize={10}
      minTableWidthClass="min-w-[42rem]"
      searchPlaceholder="ค้นหาชื่อ รพ.สต.…"
      facetFilters={facetFilters}
    />
  );
}

function CohortDataTable({ rows }: { rows: KpiCohortRow[] }) {
  const columns = useMemo<DataTableColumnDef<KpiCohortRow>[]>(
    () => [
      {
        accessorKey: "label",
        meta: { label: "ทะเบียนผู้ป่วย" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ทะเบียนผู้ป่วย" />
        ),
        cell: ({ row }) => (
          <Link
            href={row.original.href}
            className="inline-flex items-center gap-2 font-semibold text-foreground hover:text-primary"
          >
            <span>{row.original.label}</span>
            <span className="rounded border border-primary/20 bg-primary/8 px-1.5 py-0.5 text-[0.65rem] font-semibold text-primary">
              {row.original.code}
            </span>
          </Link>
        ),
      },
      {
        accessorKey: "newPatients",
        meta: { label: "รายใหม่ (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รายใหม่ (ราย)" align="right" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-primary tabular-nums">
            {numberFormat.format(row.original.newPatients)}
          </span>
        ),
      },
      {
        accessorKey: "returningPatients",
        meta: { label: "รายเก่า (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รายเก่า (ราย)" align="right" />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {numberFormat.format(row.original.returningPatients)}
          </span>
        ),
      },
      {
        accessorKey: "totalPatients",
        meta: { label: "รวมทั้งหมด (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="รวมทั้งหมด (ราย)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold tabular-nums">
            {numberFormat.format(row.original.totalPatients)}
          </span>
        ),
      },
      {
        accessorKey: "visitedPatients",
        meta: { label: "เยี่ยมบ้านแล้ว (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="เยี่ยมบ้านแล้ว (ราย)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-healthcare tabular-nums">
            {numberFormat.format(row.original.visitedPatients)}
          </span>
        ),
      },
      {
        accessorKey: "coverageRate",
        meta: { label: "ความครอบคลุม (%)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="ความครอบคลุม (%)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-bold tabular-nums">
            {row.original.coverageRate.toFixed(1)}%
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={rows}
      defaultPageSize={10}
      minTableWidthClass="min-w-[46rem]"
      searchPlaceholder="ค้นหาทะเบียนหรือรหัสโรค…"
    />
  );
}

function CtPttypeDataTable({
  ctSummary,
}: {
  ctSummary: KpiDashboardData["ctSummary"];
}) {
  const columns = useMemo<DataTableColumnDef<CtPttypeRow>[]>(
    () => [
      {
        accessorKey: "group",
        meta: { label: "กลุ่มสิทธิการรักษา" },
        header: ({ column }) => (
          <SortableHeader column={column} label="กลุ่มสิทธิการรักษา" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">
            {row.original.group}
          </span>
        ),
      },
      {
        accessorKey: "items",
        meta: { label: "จำนวนรายการ", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="จำนวนรายการ" align="right" />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {numberFormat.format(row.original.items)}
          </span>
        ),
      },
      {
        accessorKey: "patients",
        meta: { label: "ผู้ป่วย (ราย)", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย (ราย)" align="right" />
        ),
        cell: ({ row }) => (
          <span className="tabular-nums">
            {numberFormat.format(row.original.patients)}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        meta: { label: "มูลค่ารวม (บาท)", align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label="มูลค่ารวม (บาท)"
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-primary tabular-nums">
            {numberFormat.format(row.original.amount)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      data={ctSummary.byPttype}
      defaultPageSize={10}
      minTableWidthClass="min-w-[30rem]"
      searchPlaceholder="ค้นหากลุ่มสิทธิการรักษา…"
      showColumnToggle={false}
      footerContent={
        <tr className="tabular-nums">
          <th scope="row" className="px-4 py-3 text-start">
            รวมทั้งหมด
          </th>
          <td className="px-4 py-3 text-end">
            {numberFormat.format(ctSummary.totalItems)}
          </td>
          <td className="px-4 py-3 text-end">
            {numberFormat.format(ctSummary.totalPatients)}
          </td>
          <td className="px-4 py-3 text-end font-bold text-primary">
            {numberFormat.format(ctSummary.totalAmount)} บาท
          </td>
        </tr>
      }
    />
  );
}

export function KpiDashboard({
  periodPresets,
  healthCenters,
  initialData,
  initialError,
}: {
  periodPresets: KpiPeriodPresets;
  healthCenters: RegistryHealthCenterOption[];
  initialData: KpiDashboardData | null;
  initialError?: string;
}) {
  const [dates, setDates] = useState(
    initialData?.filters
      ? {
          startDate: initialData.filters.startDate,
          endDate: initialData.filters.endDate,
        }
      : periodPresets.defaultDates,
  );
  const [healthCenterId, setHealthCenterId] = useState(
    initialData?.filters.healthCenterId ?? "all",
  );

  const [{ data, error, lastSubmission }, formAction, pending] = useActionState(
    submitKpi,
    {
      data: initialData,
      error: initialError,
    },
  );

  function resetFilters() {
    setDates(periodPresets.defaultDates);
    setHealthCenterId("all");
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Filter Card */}
      <form
        action={formAction}
        aria-labelledby="kpi-filters-title"
        className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-[0_10px_32px_-24px] shadow-primary/40"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3 sm:px-5">
          <h2
            id="kpi-filters-title"
            className="flex items-center gap-2.5 text-sm font-semibold sm:text-base"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <ListFilter aria-hidden="true" className="size-4" />
            </span>
            กำหนดช่วงปีงบประมาณและตัวกรอง KPI
          </h2>
          <div className="flex items-center gap-1.5">
            <Button
              type="submit"
              name="forceRefresh"
              value="1"
              variant="ghost"
              size="sm"
              disabled={pending}
              title="ดึงข้อมูลล่าสุดจาก HOSxP โดยไม่ใช้แคช"
              className="text-muted-foreground hover:text-primary"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn(pending && "motion-safe:animate-spin")}
              />
              รีเฟรชข้อมูล
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="text-muted-foreground"
            >
              <RotateCcw aria-hidden="true" /> คืนค่าปีงบฯ ปัจจุบัน
            </Button>
          </div>
        </div>

        <div className="grid items-end gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(18rem,1.6fr)_minmax(0,1.1fr)_auto]">
          <PalliativeDateRange
            dates={dates}
            today={periodPresets.today}
            maxDate={periodPresets.today}
            onChange={setDates}
          />

          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            หน่วยบริการ (รพ.สต.)
            <span className="relative">
              <select
                name="healthCenterId"
                value={healthCenterId}
                onChange={(event) => setHealthCenterId(event.target.value)}
                className={`${inputClass} appearance-none pe-9`}
              >
                <option value="all">ทุกหน่วยบริการ (เฉพาะในเขตบริการ)</option>
                {healthCenters.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </span>
          </label>

          <Button
            type="submit"
            size="lg"
            disabled={pending}
            className="h-13 gap-2 rounded-xl px-5 shadow-md shadow-primary/20 sm:col-span-2 lg:col-span-1"
          >
            <Search aria-hidden="true" />
            {pending ? "กำลังคำนวณ…" : "คำนวณ KPI"}
          </Button>
        </div>

        {/* Fiscal Year & Quarter Quick Presets */}
        <div
          role="group"
          aria-label="ช่วงปีงบประมาณและไตรมาสด่วน"
          className="flex flex-wrap items-center gap-2 border-t border-primary/10 bg-muted/25 px-4 py-3 sm:px-5"
        >
          <span className="me-1 text-xs font-medium text-muted-foreground">
            ช่วงเวลาด่วน
          </span>
          {periodPresets.presets.map((preset) => {
            const selected =
              dates.startDate === preset.dates.startDate &&
              dates.endDate === preset.dates.endDate;
            return (
              <Button
                key={preset.id}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={selected}
                onClick={() => setDates(preset.dates)}
                className="rounded-full border-primary/10 bg-card px-3 text-xs aria-pressed:border-primary/25 aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                {preset.label}
              </Button>
            );
          })}
        </div>
      </form>

      {error && !pending && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
          <p
            role="alert"
            className="flex items-start gap-2 text-sm text-destructive"
          >
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            {error}
          </p>
          {lastSubmission && (
            <Button
              type="button"
              variant="outline"
              onClick={() => startTransition(() => formAction(lastSubmission))}
            >
              ลองอีกครั้ง
            </Button>
          )}
        </div>
      )}

      {pending && <KpiPendingSkeleton />}

      {!pending && data && (
        <>
          {/* 4 Executive Summary Cards */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-start gap-3.5 rounded-2xl border border-primary/15 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
                <CheckCircle2 aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  ตัวชี้วัดผ่านเกณฑ์เป้าหมาย
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {data.passedCount}{" "}
                  <span className="text-sm font-medium text-muted-foreground">
                    / {data.evaluatedCount} ตัวชี้วัด
                  </span>
                </p>
                <p className="mt-1 text-[0.7rem] text-muted-foreground">
                  เกณฑ์ประเมินเป้าหมายหลัก 10 รายการ
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Target aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  ความครอบคลุมเยี่ยมบ้านรวม
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-primary tabular-nums">
                  {data.overallCoverageRate.toFixed(1)}%
                </p>
                <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
                  เยี่ยมแล้ว {numberFormat.format(data.totalVisitedPatients)} /{" "}
                  {numberFormat.format(data.totalTargetPatients)} ราย
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary/12 text-secondary">
                <House aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  จำนวนการออกเยี่ยมบ้านรวม
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {numberFormat.format(data.totalHomeVisits)}{" "}
                  <span className="text-xs font-medium text-muted-foreground">
                    ครั้ง
                  </span>
                </p>
                <p className="mt-1 text-[0.7rem] text-muted-foreground">
                  บันทึกบริการชุมชนใน HOSxP
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
                <Banknote aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  มูลค่า CT Scan ในช่วงเวลา
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">
                  {numberFormat.format(data.ctSummary.totalAmount)}{" "}
                  <span className="text-xs font-medium text-muted-foreground">
                    บาท
                  </span>
                </p>
                <p className="mt-1 text-[0.7rem] text-muted-foreground tabular-nums">
                  {numberFormat.format(data.ctSummary.totalItems)} รายการ ·{" "}
                  {numberFormat.format(data.ctSummary.totalPatients)} ราย
                </p>
              </div>
            </div>
          </div>

          {/* Detailed Tabs */}
          <section className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm">
            <Tabs.Root defaultValue="scorecard">
              <div className="overflow-x-auto border-b border-primary/10 bg-muted/20 px-2 sm:px-4">
                <Tabs.List className="flex min-w-max items-center gap-1">
                  <Tabs.Tab value="scorecard" className={tabClass}>
                    <ClipboardCheck aria-hidden="true" className="size-4" />
                    ตารางตัวชี้วัด KPI
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums">
                      {data.indicators.length}
                    </span>
                  </Tabs.Tab>
                  <Tabs.Tab value="monthly" className={tabClass}>
                    <TrendingUp aria-hidden="true" className="size-4" />
                    แนวโน้มรายเดือน
                  </Tabs.Tab>
                  <Tabs.Tab value="rpst" className={tabClass}>
                    <Building2 aria-hidden="true" className="size-4" />
                    เปรียบเทียบ รพ.สต.
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums">
                      {data.byRpst.length}
                    </span>
                  </Tabs.Tab>
                  <Tabs.Tab value="cohorts" className={tabClass}>
                    <UsersRound aria-hidden="true" className="size-4" />
                    รายใหม่ / รายเก่า & CT Scan
                  </Tabs.Tab>
                </Tabs.List>
              </div>

              <Tabs.Panel value="scorecard" className="p-4 outline-none sm:p-6">
                <IndicatorTable data={data} />
              </Tabs.Panel>

              <Tabs.Panel
                value="monthly"
                className="space-y-5 p-4 outline-none sm:p-6"
              >
                <KpiMonthlyTrendChart
                  data={data.monthlyTrend}
                  startDate={data.filters.startDate}
                  endDate={data.filters.endDate}
                />
                <MonthlyDataTable rows={data.monthlyTrend} />
              </Tabs.Panel>

              <Tabs.Panel
                value="rpst"
                className="space-y-5 p-4 outline-none sm:p-6"
              >
                <KpiRpstCoverageChart data={data.byRpst} targetPercent={70} />
                <RpstScorecardTable rows={data.byRpst} />
              </Tabs.Panel>

              <Tabs.Panel
                value="cohorts"
                className="space-y-6 p-4 outline-none sm:p-6"
              >
                <div className="space-y-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-primary">
                    <UsersRound aria-hidden="true" className="size-4" />
                    สรุปผู้ป่วยรายใหม่ / รายเก่า แยกตามทะเบียน
                  </h3>
                  <CohortDataTable rows={data.cohorts} />
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-primary">
                      <ScanLine aria-hidden="true" className="size-4" />
                      สรุป CT Scan แยกตามสิทธิการรักษา (ทั้งโรงพยาบาล)
                    </h3>
                    <Link
                      href="/ct-scan"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      เปิดรายงาน CT Scan แบบละเอียด
                      <ArrowUpRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                  <CtPttypeDataTable ctSummary={data.ctSummary} />
                </div>
              </Tabs.Panel>
            </Tabs.Root>
          </section>
        </>
      )}
    </div>
  );
}
