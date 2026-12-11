import { ReportDataTable } from "@/components/report-data-table";
import { RpstBarChart } from "@/components/rpst-bar-chart";
import { Skeleton } from "@/components/ui/skeleton";
import { ClipboardList } from "lucide-react";
import Link from "next/link";
import { getSearchMonths, isDate, type SearchDates } from "../lib/search-dates";
import {
  getPalliativeCountsByHealthCenter,
  getPalliativePainCounts,
  getPalliativePatientCounts,
  type PalliativeHealthCenterCount,
} from "../queries";
import { PalliativeReportFilters } from "./palliative-report-filters";

const reports = [
  { id: "rpst", label: "แยกตาม รพ.สต." },
  { id: "new", label: "จำนวนผู้ป่วยรายใหม่" },
  { id: "comparison", label: "ผู้ป่วยรายใหม่ / รายเก่า" },
  { id: "pain", label: "ผู้ป่วย (Pain)" },
] as const;

const reportPath = "/palliative/reports";

type ReportId = (typeof reports)[number]["id"];

function ReportHeading() {
  return (
    <h1 className="flex items-center gap-3 rounded-xl border border-primary/10 bg-muted px-4 py-4 text-xl font-bold text-primary sm:px-6 sm:text-2xl">
      <ClipboardList aria-hidden="true" className="size-6 shrink-0" />
      ระบบรายงาน Palliative Care
    </h1>
  );
}

async function getReportData(
  report: ReportId,
  dates: SearchDates,
): Promise<{
  rows: { label: string; count: number }[];
  chartData?: PalliativeHealthCenterCount[];
}> {
  if (report === "rpst") {
    const chartData = await getPalliativeCountsByHealthCenter({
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

  if (report === "pain") {
    const scores = await getPalliativePainCounts(dates);
    return {
      rows: [
        { label: "ผู้ป่วยที่พบอาการปวด (PS > 0)", count: scores.slice(1).reduce((sum, count) => sum + count, 0) },
        { label: "ผู้ป่วยที่มีคะแนน PS บันทึกไว้", count: scores.reduce((sum, count) => sum + count, 0) },
        ...scores.map((count, score) => ({ label: `คะแนน ${score}/10`, count })),
      ],
    };
  }

  const { newPatients, returningPatients } = await getPalliativePatientCounts(dates);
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

export async function PalliativeReports({ filters }: {
  filters: Record<string, string | string[] | undefined>;
}) {
  const selected = reports.find(({ id }) => id === filters.report) ?? reports[0];
  const { current, today } = getSearchMonths();
  const { startDate = current.startDate, endDate = today } = filters;
  const dates = isDate(startDate) && isDate(endDate) && startDate <= endDate && endDate <= today
    ? { startDate, endDate }
    : null;
  const data = dates ? await getReportData(selected.id, dates).catch(() => null) : null;
  const initialDates = dates ?? { startDate: current.startDate, endDate: today };

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <ReportHeading />
      <div className="grid gap-4 md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="ประเภทรายงาน" className="flex flex-wrap self-start rounded-xl border bg-card p-2 md:flex-col">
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
          <h2 className="text-lg font-semibold sm:text-xl">รายงาน{selected.label}</h2>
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
                {selected.id === "rpst"
                  ? "นับจำนวนผู้ป่วยประคับประคอง (รหัส Z515) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต."
                  : selected.id === "pain"
                    ? "นับผู้ป่วยที่ตรวจพบ Z515 และมีคะแนน PS ในบันทึกการรับบริการ โดยใช้คะแนนสูงสุดของแต่ละคนในช่วงที่เลือก"
                    : "นับผู้ป่วยคนละหนึ่งครั้งจากรหัส Z515 รายใหม่คือผู้ที่พบรหัสนี้ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการด้วยรหัสนี้"}
              </p>
              {data.chartData && (
                <RpstBarChart
                  data={data.chartData}
                  startDate={dates.startDate}
                  endDate={dates.endDate}
                  title="กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยประคับประคองแยกตาม รพ.สต."
                  emptyMessage="ไม่พบข้อมูลผู้ป่วยประคับประคองสำหรับแสดงกราฟในช่วงวันที่ที่เลือก"
                />
              )}
              <ReportDataTable
                rows={
                  selected.id === "rpst"
                    ? data.rows.slice(0, -1)
                    : data.rows
                }
                unit="คน"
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
            <p role="alert" className="rounded-lg border border-destructive/20 p-3 text-sm text-destructive">
              {dates ? "อ่านข้อมูลรายงานจาก HOSxP ไม่สำเร็จ กรุณาลองใหม่" : "กรุณาเลือกช่วงวันที่ให้ถูกต้อง โดยวันที่สิ้นสุดต้องไม่เกินวันนี้"}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export function PalliativeReportsSkeleton() {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5" role="status">
      <span className="sr-only">กำลังโหลดรายงาน Palliative Care</span>
      <ReportHeading />
      <div className="grid gap-4 md:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="flex flex-wrap gap-2 self-start rounded-xl border bg-card p-2 md:flex-col">
          {reports.map(({ id }) => <Skeleton key={id} className="h-9 w-28 md:w-full" />)}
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
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </section>
  );
}
