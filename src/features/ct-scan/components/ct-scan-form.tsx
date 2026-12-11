"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import { PalliativeDateRange } from "@/features/palliative/components/palliative-date-range";
import {
  SearchResultsSkeleton,
  SearchStart,
} from "@/features/palliative/components/search-feedback";
import type { getSearchMonths } from "@/features/palliative/lib/search-dates";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  Banknote,
  CalendarDays,
  ChevronDown,
  CircleAlert,
  ClipboardList,
  Download,
  ListFilter,
  Phone,
  Printer,
  RotateCcw,
  Search,
  UsersRound,
} from "lucide-react";
import { startTransition, useActionState, useMemo, useState } from "react";
import { toast } from "sonner";
import { searchCtScan, type CtScanSearchResult } from "../actions";
import {
  ctPttypeOptions,
  type CtPttypeGroup,
  type CtScanRow,
} from "../types";
import { CtScanChart } from "./ct-scan-chart";

const inputClass =
  "h-13 w-full min-w-0 rounded-xl border border-primary/15 bg-card px-3 text-base outline-none transition-colors hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 sm:text-sm";

const numberFormat = new Intl.NumberFormat("th-TH");

type SearchViewState = {
  result?: CtScanSearchResult;
  failure?: { message: string; submission: FormData };
};

async function submitSearch(
  previous: SearchViewState,
  submission: FormData,
): Promise<SearchViewState> {
  try {
    const response = await searchCtScan(submission);
    if (response.status === "success") return { result: response };
    toast.error(response.message);
    return {
      result: previous.result,
      failure: { message: response.message, submission },
    };
  } catch {
    const message = "การค้นหาขัดข้อง กรุณาลองอีกครั้ง";
    toast.error(message);
    return {
      result: previous.result,
      failure: { message, submission },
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

function exportCtScanCsv(rows: CtScanRow[], startDate: string, endDate: string) {
  const headers = [
    "วันที่",
    "HN",
    "เลขบัตรประชาชน",
    "ชื่อ - สกุล",
    "เบอร์โทร",
    "สิทธิการรักษา",
    "แผนก",
    "ICD9",
    "รายการ CT-Scan",
    "ราคาต่อหน่วย (บาท)",
    "จำนวน",
    "ราคารวม (บาท)",
  ];
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      [
        formatBuddhistDate(row.vstdate),
        row.hn,
        row.cid ? `="${row.cid}"` : "",
        row.fullName,
        row.phone ? `="${row.phone}"` : "",
        row.pttypeName ?? "",
        row.department,
        row.icd9 ?? "",
        row.ctName ?? row.icode,
        row.unitPrice,
        row.qty,
        row.sumPrice,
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
  link.download = `ct-scan-${startDate}-to-${endDate}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast.success("ส่งออกไฟล์ CSV รายการ CT Scan เรียบร้อยแล้ว");
}

function CtScanResults({ result }: { result: CtScanSearchResult }) {
  const { data, filters } = result;

  const columns = useMemo<DataTableColumnDef<CtScanRow>[]>(
    () => [
      {
        accessorKey: "vstdate",
        meta: { label: "วันที่" },
        header: ({ column }) => (
          <SortableHeader column={column} label="วันที่" />
        ),
        cell: ({ row }) => (
          <time
            dateTime={row.original.vstdate}
            className="whitespace-nowrap tabular-nums"
          >
            {formatBuddhistDate(row.original.vstdate)}
          </time>
        ),
      },
      {
        id: "patient",
        accessorFn: (row) => `${row.fullName} ${row.hn} ${row.cid ?? ""}`,
        meta: { label: "ผู้ป่วย / HN" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย / HN" />
        ),
        cell: ({ row }) => (
          <div className="min-w-[10rem]">
            <p className="font-semibold text-foreground">
              {row.original.fullName || "ไม่ระบุชื่อ"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              HN {row.original.hn}
            </p>
          </div>
        ),
      },
      {
        accessorKey: "cid",
        meta: { label: "เลขบัตรประชาชน" },
        header: "เลขบัตรประชาชน",
        cell: ({ row }) => (
          <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
            {row.original.cid || "–"}
          </span>
        ),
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
            return <span className="text-xs text-muted-foreground">–</span>;
          }
          const telHref = phone.replace(/[^\d+]/g, "");
          return telHref ? (
            <a
              href={`tel:${telHref}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap text-foreground tabular-nums hover:text-primary hover:underline"
            >
              <Phone aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
              {phone}
            </a>
          ) : (
            <span className="text-xs whitespace-nowrap tabular-nums">{phone}</span>
          );
        },
      },
      {
        accessorKey: "pttypeName",
        meta: { label: "สิทธิการรักษา" },
        header: ({ column }) => (
          <SortableHeader column={column} label="สิทธิการรักษา" />
        ),
        cell: ({ row }) => (
          <span className="text-xs text-foreground">
            {row.original.pttypeName || "–"}
          </span>
        ),
      },
      {
        accessorKey: "department",
        filterFn: "equalsString",
        meta: { label: "แผนก" },
        header: ({ column }) => (
          <SortableHeader column={column} label="แผนก" />
        ),
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-flex rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
              row.original.department === "ER"
                ? "bg-destructive/10 text-destructive"
                : row.original.department === "OPD"
                  ? "bg-muted text-muted-foreground"
                  : "bg-primary/10 text-primary",
            )}
          >
            {row.original.department}
          </span>
        ),
      },
      {
        accessorKey: "icd9",
        meta: { label: "ICD9" },
        header: "ICD9",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.icd9 || "–"}
          </span>
        ),
      },
      {
        id: "ctName",
        accessorFn: (row) => row.ctName ?? row.icode,
        meta: { label: "รายการ CT-Scan" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รายการ CT-Scan" />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.original.ctName || row.original.icode}
          </span>
        ),
      },
      {
        accessorKey: "unitPrice",
        meta: { label: "ราคาต่อหน่วย", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ราคาต่อหน่วย" align="right" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">
            {numberFormat.format(row.original.unitPrice)}
          </span>
        ),
      },
      {
        accessorKey: "qty",
        meta: { label: "จำนวน", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="จำนวน" align="center" />
        ),
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">
            {numberFormat.format(row.original.qty)}
          </span>
        ),
      },
      {
        accessorKey: "sumPrice",
        meta: { label: "ราคารวม (บาท)", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ราคารวม (บาท)" align="right" />
        ),
        cell: ({ row }) => (
          <span className="font-semibold whitespace-nowrap text-primary tabular-nums">
            {numberFormat.format(row.original.sumPrice)}
          </span>
        ),
      },
    ],
    [],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(() => {
    const departments = Array.from(
      new Set(data.rows.map((row) => row.department).filter(Boolean)),
    ).sort((a, b) => a.localeCompare(b, "th"));

    return departments.length > 1
      ? [
          {
            columnId: "department",
            label: "แผนก",
            options: departments.map((dep) => ({ label: dep, value: dep })),
          },
        ]
      : [];
  }, [data.rows]);

  return (
    <div className="space-y-5">
      {/* KPI Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3.5 rounded-2xl border border-primary/15 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Banknote aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              จำนวนเงินรวม
            </p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-primary tabular-nums sm:text-2xl">
              {numberFormat.format(data.totalAmount)}{" "}
              <span className="text-xs font-semibold text-muted-foreground">
                บาท
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
            <ClipboardList aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              จำนวนรายการตรวจ
            </p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl">
              {numberFormat.format(data.totalItems)}{" "}
              <span className="text-xs font-medium text-muted-foreground">
                รายการ ({numberFormat.format(data.totalQty)} ชิ้น)
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-2xl border border-primary/10 bg-card p-4 shadow-xs">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-healthcare/12 text-healthcare">
            <UsersRound aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              จำนวนผู้ป่วย (HN ไม่ซ้ำ)
            </p>
            <p className="mt-0.5 text-xl font-bold tracking-tight text-foreground tabular-nums sm:text-2xl">
              {numberFormat.format(data.totalPatients)}{" "}
              <span className="text-xs font-medium text-muted-foreground">
                ราย
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Recharts Summary by Pttype */}
      <CtScanChart
        data={data.byPttype}
        startDate={filters.startDate}
        endDate={filters.endDate}
      />

      {/* Detailed TanStack DataTable */}
      <section aria-labelledby="ct-scan-results-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="ct-scan-results-title" className="text-lg font-semibold">
              รายการตรวจ CT Scan
            </h2>
            {data.truncated && (
              <p className="text-xs text-muted-foreground">
                แสดงสูงสุด 2,000 รายการแรกในช่วงวันที่ที่เลือก
              </p>
            )}
          </div>
          <p className="flex items-center gap-1.5 rounded-lg bg-muted/55 px-2.5 py-1.5 text-xs text-muted-foreground">
            <CalendarDays
              aria-hidden="true"
              className="size-3.5 shrink-0 text-primary"
            />
            <span>
              {formatBuddhistDate(filters.startDate)} –{" "}
              {formatBuddhistDate(filters.endDate)}
            </span>
          </p>
        </div>

        <DataTable
          columns={columns}
          data={data.rows}
          defaultPageSize={10}
          minTableWidthClass="min-w-[74rem]"
          searchPlaceholder="ค้นหา HN, ชื่อผู้ป่วย, เบอร์โทร, รายการ CT, สิทธิ หรือ ICD9…"
          facetFilters={facetFilters}
          emptyTitle="ไม่พบรายการตรวจ CT Scan"
          emptyDescription="ลองปรับช่วงวันที่ สิทธิการรักษา หรือคำค้นหา"
          toolbarActions={
            data.rows.length > 0 ? (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    exportCtScanCsv(data.rows, filters.startDate, filters.endDate)
                  }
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
            <tr>
              <td colSpan={9} className="px-4 py-3 text-end text-sm">
                จำนวนเงินรวมทั้งหมด ({numberFormat.format(data.totalItems)}{" "}
                รายการ)
              </td>
              <td className="px-4 py-3 text-center text-sm tabular-nums">
                {numberFormat.format(data.totalQty)}
              </td>
              <td className="px-4 py-3 text-end text-base font-bold whitespace-nowrap text-primary tabular-nums">
                {numberFormat.format(data.totalAmount)} บาท
              </td>
            </tr>
          }
        />
      </section>
    </div>
  );
}

export function CtScanForm({
  months,
}: {
  months: ReturnType<typeof getSearchMonths>;
}) {
  const [dates, setDates] = useState(months.current);
  const [term, setTerm] = useState("");
  const [pttypeGroup, setPttypeGroup] = useState<CtPttypeGroup>("all");
  const [{ result, failure }, searchAction, pending] = useActionState(
    submitSearch,
    {},
  );

  function resetFilters() {
    setDates(months.current);
    setTerm("");
    setPttypeGroup("all");
  }

  return (
    <div className="space-y-5">
      <form
        action={searchAction}
        aria-labelledby="ct-scan-filters-title"
        className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-[0_10px_32px_-24px] shadow-primary/40"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3 sm:px-5">
          <h2
            id="ct-scan-filters-title"
            className="flex items-center gap-2.5 text-sm font-semibold sm:text-base"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <ListFilter aria-hidden="true" className="size-4" />
            </span>
            ตัวกรองรายงาน CT Scan
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="text-muted-foreground"
          >
            <RotateCcw aria-hidden="true" /> คืนค่าตัวกรอง
          </Button>
        </div>

        <div className="grid items-end gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(17rem,1.6fr)_minmax(0,1.15fr)_auto]">
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            HN หรือชื่อผู้ป่วย
            <span className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                className={`${inputClass} ps-9`}
                name="term"
                autoComplete="off"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                maxLength={100}
              />
            </span>
          </label>

          <PalliativeDateRange
            dates={dates}
            today={months.today}
            onChange={setDates}
          />

          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            สิทธิการรักษา
            <span className="relative">
              <select
                className={`${inputClass} appearance-none pe-9`}
                name="pttypeGroup"
                value={pttypeGroup}
                onChange={(event) =>
                  setPttypeGroup(event.target.value as CtPttypeGroup)
                }
              >
                {ctPttypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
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
            className="h-13 gap-2 rounded-xl px-5 shadow-md shadow-primary/20 sm:col-span-2 xl:col-span-1"
          >
            <Search aria-hidden="true" />{" "}
            {pending ? "กำลังค้นหา…" : "ค้นหา"}
          </Button>
        </div>

        <div
          role="group"
          aria-label="ช่วงวันที่ด่วน"
          className="flex flex-wrap items-center gap-2 border-t border-primary/10 bg-muted/25 px-4 py-3 sm:px-5"
        >
          <span className="me-1 text-xs font-medium text-muted-foreground">
            ช่วงด่วน
          </span>
          {(
            [
              ["current", "เดือนนี้"],
              ["previous", "เดือนก่อน"],
            ] as const
          ).map(([key, label]) => {
            const range = months[key];
            const selected =
              dates.startDate === range.startDate &&
              dates.endDate === range.endDate;
            return (
              <Button
                key={key}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={selected}
                onClick={() => setDates(range)}
                className="rounded-full border-primary/10 bg-card px-3 aria-pressed:border-primary/25 aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                {label}
              </Button>
            );
          })}
        </div>
      </form>

      {failure && !pending && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />{" "}
            {failure.message}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              startTransition(() => searchAction(failure.submission))
            }
          >
            ลองอีกครั้ง
          </Button>
        </div>
      )}

      {pending && <SearchResultsSkeleton />}
      {!pending && result && (
        <CtScanResults
          key={`${result.filters.startDate}:${result.filters.endDate}:${result.filters.pttypeGroup}:${result.filters.term}`}
          result={result}
        />
      )}
      {!pending && !result && !failure && <SearchStart />}
    </div>
  );
}
