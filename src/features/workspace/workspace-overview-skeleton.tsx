import { Skeleton } from "@/components/ui/skeleton";

export function WorkspaceOverviewSkeleton() {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <p role="status" className="sr-only">
        กำลังโหลดหน้าภาพรวมพื้นที่ทำงาน
      </p>

      {/* Hero + Quick EMR Search Skeleton */}
      <div className="rounded-2xl border border-primary/15 bg-card p-5 sm:p-7">
        <div className="max-w-2xl space-y-4">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full bg-primary/10" />
            <Skeleton className="h-6 w-36 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-8 w-64 max-w-full bg-primary/15" />
            <Skeleton className="h-4 w-lg max-w-full" />
          </div>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Skeleton className="h-12 flex-1 rounded-xl" />
            <Skeleton className="h-12 rounded-xl bg-primary/15 sm:w-36" />
          </div>
        </div>
      </div>

      {/* 4 KPI Cards Skeleton */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="flex items-center gap-3.5 rounded-2xl border border-primary/10 bg-card p-4"
          >
            <Skeleton className="size-11 shrink-0 rounded-xl bg-primary/10" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-24 bg-primary/15" />
            </div>
          </div>
        ))}
      </div>

      {/* Chart Skeleton */}
      <div className="rounded-2xl border border-primary/10 bg-card p-5">
        <Skeleton className="h-5 w-60 bg-primary/15" />
        <Skeleton className="mt-2 h-3.5 w-72 max-w-full" />
        <Skeleton className="mt-5 h-68 w-full rounded-xl" />
      </div>

      {/* Registry Cards Skeleton */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className="space-y-4 rounded-2xl border border-primary/10 bg-card p-4"
          >
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-xl bg-primary/10" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-40" />
              </div>
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-9 flex-1 rounded-xl" />
              <Skeleton className="h-9 w-24 rounded-xl" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
