"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import { recordClientAuditEvent } from "@/lib/audit/actions";
import {
  Banknote,
  CalendarDays,
  Download,
  FileCheck2,
  FileSpreadsheet,
  Phone,
  Printer,
  RefreshCw,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { toast } from "sonner";
import type { PalliativeEclaimData, PalliativeEclaimRow } from "../types";
import { EclaimMonthlyChart } from "./eclaim-chart";

const countFormat = new Intl.NumberFormat("th-TH");
const currencyFormat = new Intl.NumberFormat("th-TH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

type EclaimTableRow = PalliativeEclaimRow & {
  yearGroup: string;
};

function escapeCsvCell(value: string | number | null | undefined): string {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

function exportEclaimCsv(rows: PalliativeEclaimRow[]) {
  const headers = [
    "HN",
    "ชื่อ - สกุล",
    "เบอร์โทร",
    "งวดวันที่ (ไฟล์)",
    "เดือน/ปี (พ.ศ.)",
    "ยอดตอบกลับ (บาท)",
    "REP",
    "ชื่อไฟล์ REP",
  ];
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        row.hn,
        row.patientName,
        row.phone ? `="${row.phone}"` : "",
        row.periodKey,
        row.periodLabel,
        row.amount,
        row.rep,
        row.fileName,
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
  link.download = `palliative-eclaim-reimbursed.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  void recordClientAuditEvent({
    action: "export_csv",
    resource: "palliative-eclaim",
    detail: `ส่งออกรายการ E-Claim ที่ได้รับเงินแล้ว (${rows.length} รายการ)`,
  });
  toast.success("ส่งออกไฟล์ CSV รายการ E-Claim เรียบร้อยแล้ว");
}

function compareDesc(a: string, b: string): number {
  return a < b ? 1 : a > b ? -1 : 0;
}

function extractYearLabel(periodKey: string): string {
  const match = periodKey.match(/^(\d{4})-/);
  if (!match) return "ไม่ระบุปี";
  const rawYear = Number(match[1]);
  const beYear = rawYear > 2400 ? rawYear : rawYear + 543;
  return `พ.ศ. ${beYear}`;
}

export function EclaimDashboard({ data }: { data: PalliativeEclaimData }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();

  const rows = useMemo<EclaimTableRow[]>(
    () =>
      data.rows.map((row) => ({
        ...row,
        yearGroup: extractYearLabel(row.periodKey),
      })),
    [data.rows],
  );

  const columns = useMemo<DataTableColumnDef<EclaimTableRow>[]>(
    () => [
      {
        id: "patient",
        accessorFn: (row) => `${row.patientName} ${row.hn}`,
        meta: { label: "ผู้ป่วย / HN" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย / HN" />
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="min-w-[11rem]">
              <p className="font-semibold text-foreground">{item.patientName}</p>
              {item.hn ? (
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(item.hn)}`}
                  title="เปิดเวชระเบียนผู้ป่วย (EMR)"
                  className="mt-0.5 inline-flex text-xs text-muted-foreground tabular-nums hover:text-primary hover:underline"
                >
                  HN {item.hn}
                </Link>
              ) : (
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  –
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "phone",
        meta: { label: "เบอร์โทร" },
        header: ({ column }) => (
          <SortableHeader column={column} label="เบอร์โทร" />
        ),
        cell: ({ row }) => {
          const phone = row.original.phone;
          if (!phone) {
            return <span className="text-muted-foreground">–</span>;
          }
          const telHref = phone.replace(/[^\d+]/g, "");
          return telHref ? (
            <a
              href={`tel:${telHref}`}
              className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-foreground tabular-nums hover:text-primary hover:underline"
            >
              <Phone aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              {phone}
            </a>
          ) : (
            <span className="whitespace-nowrap tabular-nums">{phone}</span>
          );
        },
      },
      {
        accessorKey: "periodKey",
        filterFn: "equalsString",
        meta: { label: "งวดวันที่" },
        header: ({ column }) => (
          <SortableHeader column={column} label="งวดวันที่" />
        ),
        cell: ({ row }) => (
          <div className="whitespace-nowrap">
            <span className="block font-medium text-foreground">
              {row.original.periodLabel}
            </span>
            {row.original.periodKey && (
              <span className="text-[0.7rem] text-muted-foreground tabular-nums">
                {row.original.periodKey}
              </span>
            )}
          </div>
        ),
      },
      {
        accessorKey: "amount",
        meta: { label: "ยอดตอบกลับ (บาท)", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ยอดตอบกลับ (บาท)" align="right" />
        ),
        cell: ({ row }) => (
          <span className="inline-flex items-center rounded-full border border-healthcare/25 bg-healthcare/12 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-healthcare tabular-nums">
            ฿{currencyFormat.format(row.original.amount)}
          </span>
        ),
      },
      {
        accessorKey: "rep",
        meta: { label: "เลขที่ REP", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="เลขที่ REP" align="center" />
        ),
        cell: ({ row }) => (
          <span className="inline-flex rounded-md border border-primary/15 bg-muted/60 px-2 py-0.5 font-mono text-xs font-semibold whitespace-nowrap text-foreground">
            {row.original.rep || "–"}
          </span>
        ),
      },
      {
        accessorKey: "fileName",
        meta: { label: "ชื่อไฟล์ REP" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ชื่อไฟล์ REP" />
        ),
        cell: ({ row }) => (
          <span
            title={row.original.fileName}
            className="block max-w-[16rem] truncate font-mono text-xs text-muted-foreground"
          >
            {row.original.fileName || "–"}
          </span>
        ),
      },
      {
        accessorKey: "yearGroup",
        filterFn: "equalsString",
        meta: { label: "ปีงวด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ปีงวด" />
        ),
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {row.original.yearGroup}
          </span>
        ),
      },
    ],
    [],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(() => {
    const years = Array.from(new Set(rows.map((r) => r.yearGroup))).sort(
      compareDesc,
    );
    const periods = Array.from(
      new Map(
        rows
          .filter((r) => r.periodKey)
          .map((r) => [r.periodKey, r.periodLabel]),
      ).entries(),
    ).sort(([a], [b]) => compareDesc(a, b));

    const filters: DataTableFacetFilter[] = [];
    if (years.length > 1) {
      filters.push({
        columnId: "yearGroup",
        label: "ปีงวด",
        options: years.map((y) => ({ label: y, value: y })),
      });
    }
    if (periods.length > 1) {
      filters.push({
        columnId: "periodKey",
        label: "งวดเดือน",
        options: periods.slice(0, 36).map(([key, label]) => ({
          label: `${label} (${key})`,
          value: key,
        })),
      });
    }
    return filters;
  }, [rows]);

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      {/* Hero Banner */}
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/15 bg-linear-to-br from-muted via-card to-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <span className="inline-flex items-center gap-2 rounded-xl bg-healthcare/12 px-3 py-1.5 text-xs font-semibold text-healthcare">
              <FileCheck2 aria-hidden="true" className="size-4" />
              Palliative Care · E-Claim Reimbursement
            </span>
            <h1 className="text-[1.55rem] leading-tight font-bold tracking-tight sm:text-3xl">
              ทะเบียนผู้ป่วยส่งเบิก E-Claim ที่ได้รับเงินแล้ว
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              ข้อมูลรายการตอบกลับและยอดเงินชดเชยค่าบริการดูแลประคับประคอง
              (Palliative Care &gt; 0) จากฐานข้อมูล <code className="rounded bg-muted px-1.5 py-0.5 text-xs">rcmdb.repeclaim</code>{" "}
              พร้อมเชื่อมเบอร์โทรและเวชระเบียน EMR จาก HOSxP
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {data.latestPeriodLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary/15 bg-card px-3 py-2 text-xs font-medium text-muted-foreground">
                <CalendarDays aria-hidden="true" className="size-3.5 text-primary" />
                งวดล่าสุด:{" "}
                <strong className="text-foreground">
                  {data.latestPeriodLabel}
                </strong>
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshing}
              onClick={() => startRefresh(() => router.refresh())}
              className="h-9 gap-1.5 rounded-xl border-primary/15 bg-card px-3 text-xs"
            >
              <RefreshCw
                aria-hidden="true"
                className={`size-3.5 text-primary ${refreshing ? "motion-safe:animate-spin" : ""}`}
              />
              รีเฟรชข้อมูล
            </Button>
          </div>
        </div>
      </header>

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-3.5 rounded-2xl border border-healthcare/20 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
            <Banknote aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              ยอดเงินชดเชยรวมทั้งหมด
            </p>
            <p className="mt-0.5 truncate text-xl font-bold tracking-tight text-healthcare tabular-nums">
              ฿{currencyFormat.format(data.totalAmount)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <FileSpreadsheet aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              รายการเบิกที่ได้รับเงิน
            </p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-foreground tabular-nums">
              {countFormat.format(data.totalRecords)}{" "}
              <span className="text-xs font-medium text-muted-foreground">
                รายการ
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary/12 text-secondary">
            <UsersRound aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              จำนวนผู้ป่วย (HN ไม่ซ้ำ)
            </p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-foreground tabular-nums">
              {countFormat.format(data.totalPatients)}{" "}
              <span className="text-xs font-medium text-muted-foreground">
                ราย
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-primary/12 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
            <TrendingUp aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              เฉลี่ยต่อรายการเบิก
            </p>
            <p className="mt-0.5 truncate text-xl font-bold tracking-tight text-foreground tabular-nums">
              ฿{currencyFormat.format(data.averageAmount)}
            </p>
          </div>
        </div>
      </div>

      {/* Monthly Bar Chart */}
      <EclaimMonthlyChart data={data.monthlySummary} />

      {/* TanStack DataTable */}
      <section aria-labelledby="eclaim-table-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="eclaim-table-title" className="text-lg font-semibold">
            รายการผู้ป่วยที่ได้รับเงินชดเชย ({countFormat.format(rows.length)} รายการ)
          </h2>
        </div>

        <DataTable
          columns={columns}
          data={rows}
          defaultPageSize={10}
          initialColumnVisibility={{ yearGroup: false }}
          minTableWidthClass="min-w-[66rem]"
          searchPlaceholder="ค้นหา HN, ชื่อ-สกุล, เบอร์โทร, งวดวันที่, เลขที่ REP หรือชื่อไฟล์…"
          facetFilters={facetFilters}
          emptyTitle="ไม่พบรายการส่งเบิก E-Claim ที่ได้รับเงิน"
          emptyDescription="ตรวจสอบเงื่อนไขการค้นหาหรือข้อมูลในตาราง rcmdb.repeclaim"
          toolbarActions={
            rows.length > 0 ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => exportEclaimCsv(data.rows)}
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
            ) : undefined
          }
          footerContent={
            rows.length > 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-3 text-end text-xs font-medium text-muted-foreground sm:text-sm"
                >
                  ยอดเงินชดเชย Palliative Care รวมทั้งหมด (
                  {countFormat.format(data.totalRecords)} รายการ ·{" "}
                  {countFormat.format(data.totalPatients)} ราย)
                </td>
                <td className="px-4 py-3 text-end text-sm font-bold whitespace-nowrap text-healthcare tabular-nums sm:text-base">
                  ฿{currencyFormat.format(data.totalAmount)} บาท
                </td>
                <td colSpan={2} className="px-4 py-3" />
              </tr>
            ) : undefined
          }
        />
      </section>
    </section>
  );
}
