import { Skeleton } from "@/components/ui/skeleton";

export function KpiSkeleton() {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <p role="status" className="sr-only">
        กำลังโหลดหน้ารายงาน KPI สุขภาพชุมชน
      </p>

      <div className="rounded-2xl border border-primary/10 bg-card p-5 sm:px-7 sm:py-6">
        <Skeleton className="mb-3 size-9 rounded-xl bg-primary/15" />
        <Skeleton className="h-8 w-72 max-w-full bg-primary/15" />
        <Skeleton className="mt-2 h-5 w-xl max-w-full" />
      </div>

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
    </section>
  );
}
