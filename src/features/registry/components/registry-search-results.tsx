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
import { CalendarDays, ChevronLeft, ChevronRight, Phone } from "lucide-react";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import type {
  RegistryHomeVisitRequest,
  RegistryHomeVisitState,
  RegistryPatient,
  RegistrySearchResult,
} from "../queries";
import { RegistryHomeVisitDialog } from "./registry-home-visit-dialog";

const numberFormat = new Intl.NumberFormat("th-TH");

type RegistryTableRow = RegistryPatient & {
  serviceKey: "yes" | "no";
  statusKey: "deceased" | "alive";
  healthCenterLabel: string;
};

function Status({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "positive" | "recorded";
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs leading-snug font-semibold whitespace-nowrap",
        tone === "positive" && "bg-healthcare/12 text-healthcare",
        tone === "recorded" && "bg-primary/12 text-primary",
        tone === "neutral" && "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

export function RegistrySearchResults({
  result,
  loadVisits,
  pdxBadgeClassName = "border-primary/25 bg-primary/10 text-primary",
  hideStatusFilter = false,
}: {
  result: RegistrySearchResult;
  loadVisits: (
    request: RegistryHomeVisitRequest,
  ) => Promise<RegistryHomeVisitState>;
  pdxBadgeClassName?: string;
  hideStatusFilter?: boolean;
}) {
  const { patients, filters } = result;

  const rows = useMemo<RegistryTableRow[]>(
    () =>
      patients.map((patient) => ({
        ...patient,
        serviceKey: patient.hasCommunityService ? "yes" : "no",
        statusKey: patient.deceased ? "deceased" : "alive",
        healthCenterLabel: patient.healthCenter || "ไม่ระบุ รพ.สต.",
      })),
    [patients],
  );

  const columns = useMemo<DataTableColumnDef<RegistryTableRow>[]>(
    () => [
      {
        id: "patient",
        accessorFn: (row) =>
          `${row.fullName} ${row.hn} ${row.pdx ?? ""} ${row.hasZ718 ? "Z718" : ""}`,
        meta: { label: "ผู้ป่วย / HN" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ป่วย / HN" />
        ),
        cell: ({ row }) => {
          const patient = row.original;
          return (
            <div className="min-w-[11rem]">
              <p className="font-semibold text-foreground">
                {patient.fullName || "ไม่ระบุชื่อ"}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(patient.hn)}`}
                  title="เปิดเวชระเบียนผู้ป่วย (EMR)"
                  className="hover:text-primary hover:underline"
                >
                  HN {patient.hn}
                </Link>
                {patient.pdx && (
                  <span
                    className={cn(
                      "inline-flex rounded border px-1.5 py-0.5 text-[0.6875rem] leading-none font-semibold",
                      pdxBadgeClassName,
                    )}
                  >
                    {patient.pdx}
                  </span>
                )}
                {patient.hasZ718 && (
                  <span className="inline-flex rounded border border-healthcare/25 bg-healthcare/10 px-1.5 py-0.5 text-[0.6875rem] leading-none font-semibold text-healthcare">
                    Z718
                  </span>
                )}
              </div>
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
        accessorKey: "lastVisit",
        meta: { label: "รับบริการล่าสุด" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รับบริการล่าสุด" />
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
        accessorKey: "healthCenterLabel",
        filterFn: "equalsString",
        meta: { label: "พื้นที่ / รพ.สต." },
        header: ({ column }) => (
          <SortableHeader column={column} label="พื้นที่ / รพ.สต." />
        ),
        cell: ({ row }) => {
          const patient = row.original;
          return (
            <div className="min-w-[9rem]">
              <span className="block font-medium text-foreground">
                {patient.healthCenter || patient.area || "–"}
              </span>
              {patient.healthCenter && patient.area && (
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {patient.area}
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "serviceKey",
        filterFn: "equalsString",
        meta: { label: "บริการชุมชน", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="บริการชุมชน" align="center" />
        ),
        cell: ({ row }) => (
          <Status
            tone={row.original.hasCommunityService ? "positive" : "neutral"}
          >
            {row.original.hasCommunityService ? "มีบริการ" : "ไม่พบ"}
          </Status>
        ),
      },
      {
        accessorKey: "statusKey",
        filterFn: "equalsString",
        meta: { label: "สถานะผู้ป่วย", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="สถานะผู้ป่วย" align="center" />
        ),
        cell: ({ row }) => (
          <Status tone={row.original.deceased ? "recorded" : "neutral"}>
            {row.original.deceased ? "เสียชีวิต" : "ไม่พบข้อมูลเสียชีวิต"}
          </Status>
        ),
      },
      {
        accessorKey: "homeVisitCount",
        enableHiding: false,
        meta: { label: "เยี่ยมบ้าน", align: "right" },
        header: ({ column }) => (
          <SortableHeader column={column} label="เยี่ยมบ้าน" align="right" />
        ),
        cell: ({ row }) => {
          const patient = row.original;
          return (
            <RegistryHomeVisitDialog
              key={`${filters.startDate}/${filters.endDate}/${patient.hn}`}
              hn={patient.hn}
              patientName={patient.fullName}
              visitCount={patient.homeVisitCount}
              startDate={filters.startDate}
              endDate={filters.endDate}
              loadVisits={loadVisits}
            />
          );
        },
      },
    ],
    [filters.endDate, filters.startDate, loadVisits, pdxBadgeClassName],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(() => {
    const rpsts = Array.from(
      new Set(rows.map((r) => r.healthCenterLabel)),
    ).sort((a, b) => a.localeCompare(b, "th"));

    const list: DataTableFacetFilter[] = [
      {
        columnId: "serviceKey",
        label: "บริการชุมชน",
        options: [
          { label: "มีบริการ", value: "yes" },
          { label: "ไม่พบ", value: "no" },
        ],
      },
      ...(!hideStatusFilter
        ? [
            {
              columnId: "statusKey",
              label: "สถานะ",
              options: [
                { label: "ไม่พบข้อมูลเสียชีวิต", value: "alive" },
                { label: "เสียชีวิต", value: "deceased" },
              ],
            },
          ]
        : []),
    ];

    if (rpsts.length > 1) {
      list.unshift({
        columnId: "healthCenterLabel",
        label: "รพ.สต.",
        options: rpsts.map((name) => ({ label: name, value: name })),
      });
    }

    return list;
  }, [hideStatusFilter, rows]);

  return (
    <section aria-labelledby="registry-results-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="registry-results-title" className="text-lg font-semibold">
          รายชื่อผู้ป่วย ({numberFormat.format(patients.length)} ราย)
        </h2>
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
