"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { CalendarDays, ChevronLeft, ChevronRight, Phone, X } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import type {
  RegistryHomeVisitRequest,
  RegistryHomeVisitState,
  RegistryPatient,
  RegistrySearchResult,
} from "../queries";
import { RegistryHomeVisitDialog } from "./registry-home-visit-dialog";

const numberFormat = new Intl.NumberFormat("th-TH");

type RegistryTableRow = RegistryPatient & {
  healthCenterLabel: string;
  pttypeLabel: string;
};

export function RegistrySearchResults({
  result,
  loadVisits,
  pdxBadgeClassName = "border-primary/25 bg-primary/10 text-primary",
  selectedHealthCenter = null,
  onClearHealthCenter,
}: {
  result: RegistrySearchResult;
  loadVisits: (
    request: RegistryHomeVisitRequest,
  ) => Promise<RegistryHomeVisitState>;
  pdxBadgeClassName?: string;
  hideStatusFilter?: boolean;
  selectedHealthCenter?: string | null;
  onClearHealthCenter?: () => void;
}) {
  const { patients, filters } = result;

  const rows = useMemo<RegistryTableRow[]>(
    () =>
      patients
        .map((patient) => ({
          ...patient,
          healthCenterLabel: patient.healthCenter || "นอกเขตบริการ",
          pttypeLabel: patient.pttypeName || "ไม่ระบุสิทธิ",
        }))
        .filter((row) =>
          selectedHealthCenter
            ? row.healthCenterLabel === selectedHealthCenter
            : true,
        ),
    [patients, selectedHealthCenter],
  );

  const columns = useMemo<DataTableColumnDef<RegistryTableRow>[]>(
    () => [
      {
        accessorKey: "homeVisitCount",
        enableHiding: false,
        meta: { label: "เยี่ยมบ้าน", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="เยี่ยมบ้าน" align="center" />
        ),
        cell: ({ row }) => {
          const patient = row.original;
          return (
            <div className="flex justify-center">
              <RegistryHomeVisitDialog
                key={`${filters.startDate}/${filters.endDate}/${patient.hn}`}
                hn={patient.hn}
                patientName={patient.fullName}
                visitCount={patient.homeVisitCount}
                startDate={filters.startDate}
                endDate={filters.endDate}
                loadVisits={loadVisits}
              />
            </div>
          );
        },
      },
      {
        id: "patient",
        accessorFn: (row) =>
          `${row.fullName} ${row.hn} ${row.phone ?? ""} ${row.pdx ?? ""} ${row.pttypeName ?? ""} ${row.address ?? ""} ${row.hasZ718 ? "Z718" : ""}`,
        meta: { label: "ผู้ป่วย / HN / เบอร์โทร" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย / HN / เบอร์โทร" />
        ),
        cell: ({ row }) => {
          const patient = row.original;
          const telHref = patient.phone?.replace(/[^\d+]/g, "") ?? "";
          return (
            <div className="min-w-[12.5rem] space-y-0.5">
              <p className="font-semibold text-foreground">
                {patient.fullName || "ไม่ระบุชื่อ"}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(patient.hn)}`}
                  title="เปิดเวชระเบียนผู้ป่วย (EMR)"
                  className="font-medium text-primary hover:underline"
                >
                  HN {patient.hn}
                </Link>
                {patient.hasZ718 && (
                  <span className="inline-flex rounded border border-healthcare/25 bg-healthcare/10 px-1.5 py-0.5 text-[0.6875rem] leading-none font-semibold text-healthcare">
                    Z718
                  </span>
                )}
              </div>
              {patient.phone && (
                <div className="text-xs tabular-nums">
                  {telHref ? (
                    <a
                      href={`tel:${telHref}`}
                      className="inline-flex items-center gap-1 font-medium whitespace-nowrap text-muted-foreground hover:text-primary hover:underline"
                    >
                      <Phone
                        aria-hidden="true"
                        className="size-3 shrink-0 text-primary"
                      />
                      {patient.phone}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">
                      {patient.phone}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "healthCenterLabel",
        filterFn: "equalsString",
        meta: { label: "รพ.สต. / ที่อยู่" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รพ.สต. / ที่อยู่" />
        ),
        cell: ({ row }) => {
          const patient = row.original;
          const displayAddress = patient.address || patient.area;
          return (
            <div className="min-w-[11rem] max-w-[16rem]">
              <span className="block font-medium text-foreground">
                {patient.healthCenter || "นอกเขตบริการ"}
              </span>
              {displayAddress && (
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                  {displayAddress}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "pdx",
        meta: { label: "PDX", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="PDX" align="center" />
        ),
        cell: ({ row }) => {
          const pdx = row.original.pdx;
          if (!pdx) return <span className="text-muted-foreground">–</span>;
          return (
            <span
              className={cn(
                "inline-flex rounded border px-1.5 py-0.5 text-xs leading-none font-semibold whitespace-nowrap",
                pdxBadgeClassName,
              )}
            >
              {pdx}
            </span>
          );
        },
      },
      {
        accessorKey: "pttypeLabel",
        filterFn: "equalsString",
        meta: { label: "สิทธิการรักษา" },
        header: ({ column }) => (
          <SortableHeader column={column} label="สิทธิการรักษา" />
        ),
        cell: ({ row }) => (
          <span
            className="block max-w-44 truncate text-xs font-medium text-foreground"
            title={row.original.pttypeLabel}
          >
            {row.original.pttypeLabel}
          </span>
        ),
      },
      {
        accessorKey: "lastVisit",
        meta: { label: "วันรับบริการล่าสุด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="วันรับบริการล่าสุด" />
        ),
        cell: ({ row }) => (
          <time
            dateTime={row.original.lastVisit}
            className="whitespace-nowrap tabular-nums"
          >
            {formatBuddhistDate(row.original.lastVisit)}
          </time>
        ),
      },
      {
        accessorKey: "lastHomeVisit",
        meta: { label: "วันเยี่ยมบ้านล่าสุด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="วันเยี่ยมบ้านล่าสุด" />
        ),
        cell: ({ row }) =>
          row.original.lastHomeVisit ? (
            <time
              dateTime={row.original.lastHomeVisit}
              className="whitespace-nowrap font-medium text-healthcare tabular-nums"
            >
              {formatBuddhistDate(row.original.lastHomeVisit)}
            </time>
          ) : (
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              ยังไม่เคยเยี่ยม
            </span>
          ),
      },
    ],
    [filters.endDate, filters.startDate, loadVisits, pdxBadgeClassName],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(() => {
    const rpsts = Array.from(
      new Set(rows.map((r) => r.healthCenterLabel)),
    ).sort((a, b) => a.localeCompare(b, "th"));
    const pttypes = Array.from(new Set(rows.map((r) => r.pttypeLabel))).sort(
      (a, b) => a.localeCompare(b, "th"),
    );

    const list: DataTableFacetFilter[] = [];

    if (rpsts.length > 1) {
      list.push({
        columnId: "healthCenterLabel",
        label: "รพ.สต.",
        options: rpsts.map((name) => ({ label: name, value: name })),
      });
    }
    if (pttypes.length > 1) {
      list.push({
        columnId: "pttypeLabel",
        label: "สิทธิการรักษา",
        options: pttypes.map((name) => ({ label: name, value: name })),
      });
    }

    return list;
  }, [rows]);

  return (
    <section aria-labelledby="registry-results-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="registry-results-title" className="text-lg font-semibold">
            รายชื่อผู้ป่วย ({numberFormat.format(rows.length)} ราย)
          </h2>
          {selectedHealthCenter && onClearHealthCenter && (
            <button
              type="button"
              onClick={onClearHealthCenter}
              className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              เฉพาะ: {selectedHealthCenter}
              <X aria-hidden="true" className="size-3" />
            </button>
          )}
        </div>
        <p className="flex items-center gap-2 rounded-lg bg-muted/55 px-3 py-1.5 text-xs text-muted-foreground">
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
        data={rows}
        defaultPageSize={10}
        minTableWidthClass="min-w-[60rem]"
        searchPlaceholder="ค้นหาในผลลัพธ์ (HN, ชื่อ-สกุล, เบอร์โทร, รหัสโรค, รพ.สต.)…"
        facetFilters={facetFilters}
        emptyTitle="ไม่พบผู้ป่วยตรงตามตัวกรอง"
        emptyDescription="ลองปรับช่วงวันที่ หน่วยบริการ หรือตรวจสอบ HN และชื่อผู้ป่วย"
      />
    </section>
  );
}

export function RegistrySearchPagination({
  result,
  action,
  pending,
}: {
  result: RegistrySearchResult;
  action: (form: FormData) => void;
  pending: boolean;
}) {
  const { filters, page, hasNextPage } = result;
  return (
    <form
      action={action}
      aria-label="เปลี่ยนชุดข้อมูลผลการค้นหา"
      className="flex flex-wrap items-center justify-center gap-2 sm:justify-end"
    >
      <input type="hidden" name="term" value={filters.term} />
      <input type="hidden" name="startDate" value={filters.startDate} />
      <input type="hidden" name="endDate" value={filters.endDate} />
      <input
        type="hidden"
        name="healthCenterId"
        value={filters.healthCenterId}
      />
      <input type="hidden" name="status" value={filters.status} />
      <Button
        type="submit"
        variant="outline"
        name="page"
        value={page - 1}
        disabled={pending || page === 1}
        className="h-9 rounded-xl"
      >
        <ChevronLeft aria-hidden="true" /> ชุดก่อนหน้า
      </Button>
      <span className="px-2 text-xs text-muted-foreground tabular-nums">
        ชุดข้อมูลที่ {numberFormat.format(page)}
      </span>
      <Button
        type="submit"
        variant="outline"
        name="page"
        value={page + 1}
        disabled={pending || !hasNextPage}
        className="h-9 rounded-xl"
      >
        ชุดถัดไป <ChevronRight aria-hidden="true" />
      </Button>
    </form>
  );
}
