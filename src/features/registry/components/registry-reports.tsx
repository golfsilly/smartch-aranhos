import { ReportDataTable } from "@/components/report-data-table";
import { RpstBarChart } from "@/components/rpst-bar-chart";
import { Skeleton } from "@/components/ui/skeleton";
import { PalliativeReportFilters } from "@/features/palliative/components/palliative-report-filters";
import {
  getSearchMonths,
  isDate,
  type SearchDates,
} from "@/features/palliative/lib/search-dates";
import { ClipboardList } from "lucide-react";
import Link from "next/link";
import {
  getRegistryCountsByHealthCenter,
  getRegistryPatientCounts,
  type ClinicalRegistryQueryConfig,
  type RegistryHealthCenterCount,
} from "../queries";

const reports = [
  { id: "rpst", label: "แยกตาม รพ.สต." },
  { id: "new", label: "จำนวนผู้ป่วยรายใหม่" },
  { id: "comparison", label: "ผู้ป่วยรายใหม่ / รายเก่า" },
] as const;

type ReportId = (typeof reports)[number]["id"];

function ReportHeading({ heading }: { heading: string }) {
  return (
    <h1 className="flex items-center gap-3 rounded-xl border border-primary/10 bg-muted px-4 py-4 text-xl font-bold text-primary sm:px-6 sm:text-2xl">
      <ClipboardList aria-hidden="true" className="size-6 shrink-0" />
      {heading}
    </h1>
  );
}

async function getReportData(
  config: ClinicalRegistryQueryConfig,
  report: ReportId,
  dates: SearchDates,
): Promise<{
  rows: { label: string; count: number }[];
  chartData?: RegistryHealthCenterCount[];
}> {
  if (report === "rpst") {
    const chartData = await getRegistryCountsByHealthCenter(config, {
      ...dates,
      term: "",
      healthCenterId: "all",
      status: "all",
    });
    const total = chartData.reduce((sum, item) => sum + item.count, 0);
    return {
      chartData,
      rows: [
        ...chartData.map(({ name, count }) => ({ label: name, count })),
        { label: "รวมผู้ป่วยทั้งหมด", count: total },
      ],
    };
  }

  const { newPatients, returningPatients } = await getRegistryPatientCounts(
    config,
    dates,
  );
  const newRow = { label: "ผู้ป่วยรายใหม่", count: newPatients };
  if (report === "new") return { rows: [newRow] };

  return {
    rows: [
      newRow,
      { label: "ผู้ป่วยรายเก่า", count: returningPatients },
      { label: "รวมผู้ป่วย", count: newPatients + returningPatients },
    ],
  };
}

export async function RegistryReports({
  config,
  reportPath,
  heading,
  rpstChartTitle,
  rpstDescription,
  cohortDescription,
  filters,
}: {
  config: ClinicalRegistryQueryConfig;
  reportPath: string;
  heading: string;
  rpstChartTitle: string;
  rpstDescription: string;
  cohortDescription: string;
  filters: Record<string, string | string[] | undefined>;
}) {
  const selected =
    reports.find(({ id }) => id === filters.report) ?? reports[0];
  const { current, today } = getSearchMonths();
  const { startDate = current.startDate, endDate = today } = filters;
  const dates =
    isDate(startDate) &&
    isDate(endDate) &&
    startDate <= endDate &&
    endDate <= today
      ? { startDate, endDate }
      : null;
  const data = dates
    ? await getReportData(config, selected.id, dates).catch(() => null)
    : null;
  const initialDates = dates ?? { startDate: current.startDate, endDate: today };

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <ReportHeading heading={heading} />
      <div className="grid gap-4 md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          aria-label="ประเภทรายงาน"
          className="flex flex-wrap self-start rounded-xl border bg-card p-2 md:flex-col"
        >
          {reports.map(({ id, label }) => (
            <Link
              key={id}
              href={{ pathname: reportPath, query: { ...dates, report: id } }}
              aria-current={selected.id === id ? "page" : undefined}
              className="rounded-md px-3 py-2.5 text-sm font-medium hover:bg-muted aria-[current=page]:bg-primary/10 aria-[current=page]:text-primary"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="min-w-0 space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="text-lg font-semibold sm:text-xl">
            รายงาน{selected.label}
          </h2>
          <PalliativeReportFilters
            key={`${selected.id}:${initialDates.startDate}:${initialDates.endDate}`}
            path={reportPath}
            report={selected.id}
            initialDates={initialDates}
            today={today}
          />
          {data && dates ? (
            <>
              <p className="text-sm text-muted-foreground">
                {selected.id === "rpst" ? rpstDescription : cohortDescription}
              </p>

              {data.chartData && (
                <RpstBarChart
                  data={data.chartData}
                  startDate={dates.startDate}
                  endDate={dates.endDate}
                  title={rpstChartTitle}
                />
              )}

              <ReportDataTable
                rows={
                  selected.id === "rpst"
                    ? data.rows.slice(0, -1)
                    : data.rows
                }
                unit="ราย"
                totalLabel={
                  selected.id === "rpst"
                    ? data.rows[data.rows.length - 1]?.label
                    : undefined
                }
                totalCount={
                  selected.id === "rpst"
                    ? data.rows[data.rows.length - 1]?.count
                    : undefined
                }
              />
            </>
          ) : (
            <p
              role="alert"
              className="rounded-lg border border-destructive/20 p-3 text-sm text-destructive"
            >
              {dates
                ? "อ่านข้อมูลรายงานจาก HOSxP ไม่สำเร็จ กรุณาลองใหม่"
                : "กรุณาเลือกช่วงวันที่ให้ถูกต้อง โดยวันที่สิ้นสุดต้องไม่เกินวันนี้"}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export function RegistryReportsSkeleton({
  heading,
  loadingLabel,
}: {
  heading: string;
  loadingLabel: string;
}) {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5" role="status">
      <span className="sr-only">{loadingLabel}</span>
      <ReportHeading heading={heading} />
      <div className="grid gap-4 md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="flex flex-wrap gap-2 self-start rounded-xl border bg-card p-2 md:flex-col">
          {reports.map(({ id }) => (
            <Skeleton key={id} className="h-9 w-28 md:w-full" />
          ))}
        </div>
        <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <Skeleton className="h-7 w-56 max-w-full" />
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-[3.375rem] w-full rounded-xl" />
            </div>
            <Skeleton className="h-13 w-full self-end rounded-xl sm:w-32" />
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </section>
  );
}
