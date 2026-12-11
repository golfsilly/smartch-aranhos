import { Skeleton } from "@/components/ui/skeleton";
import { getRegistryHealthCenters } from "@/features/registry/queries";
import { Target } from "lucide-react";
import { io } from "next/cache";
import { Suspense } from "react";
import { getKpiPeriodPresets, type KpiPeriodPresets } from "../fiscal-year";
import { getKpiDashboardData } from "../queries";
import { KpiDashboard } from "./kpi-dashboard";

function KpiBodySkeleton() {
  return (
    <div className="space-y-5 sm:space-y-6" role="status">
      <span className="sr-only">กำลังคำนวณตัวชี้วัด KPI จาก HOSxP</span>
      <div className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-lg bg-primary/10" />
            <Skeleton className="h-5 w-52" />
          </div>
          <Skeleton className="h-7 w-28" />
        </div>
        <div className="grid items-end gap-4 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[minmax(18rem,1.6fr)_minmax(0,1.1fr)_auto]">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-13 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-13 rounded-xl" />
          </div>
          <Skeleton className="h-13 rounded-xl bg-primary/15 sm:col-span-2 lg:col-span-1 lg:w-32" />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-primary/10 bg-muted/25 px-4 py-3 sm:px-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-7 w-24 rounded-full" />
          ))}
        </div>
      </div>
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
      <div className="space-y-4 rounded-2xl border border-primary/10 bg-card p-5">
        <div className="flex gap-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-9 w-32 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function KpiDashboardLoader({
  periodPresets,
}: {
  periodPresets: KpiPeriodPresets;
}) {
  const initialFilters = {
    startDate: periodPresets.defaultDates.startDate,
    endDate: periodPresets.defaultDates.endDate,
    healthCenterId: "all",
  };

  const [healthCenters, initialData] = await Promise.all([
    getRegistryHealthCenters("kpi").catch(() => []),
    getKpiDashboardData(initialFilters).catch(() => null),
  ]);

  return (
    <KpiDashboard
      periodPresets={periodPresets}
      healthCenters={healthCenters}
      initialData={initialData}
      initialError={
        initialData === null
          ? "ไม่สามารถอ่านข้อมูล KPI จาก HOSxP ได้ในขณะนี้ กรุณาลองกดคำนวณ KPI อีกครั้ง"
          : undefined
      }
    />
  );
}

export async function KpiView() {
  await io();
  const periodPresets = getKpiPeriodPresets();

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="mb-3 grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <Target aria-hidden="true" className="size-5" />
            </span>
            <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
              รายงาน KPI สุขภาพชุมชน
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              ติดตามตัวชี้วัดผลงานจาก HOSxP ครบทุกทะเบียนในระบบ
              สรุปตามปีงบประมาณ (1 ต.ค. – 30 ก.ย.) หรือช่วงวันที่ที่ต้องการ
              พร้อมกราฟแนวโน้มรายเดือนและเปรียบเทียบราย รพ.สต.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full border border-primary/15 bg-card/90 px-3 py-1 text-xs font-semibold text-primary tabular-nums">
            ปีงบประมาณ {periodPresets.currentFiscalYearBe}
          </span>
        </div>
      </header>

      <Suspense fallback={<KpiBodySkeleton />}>
        <KpiDashboardLoader periodPresets={periodPresets} />
      </Suspense>
    </section>
  );
}
