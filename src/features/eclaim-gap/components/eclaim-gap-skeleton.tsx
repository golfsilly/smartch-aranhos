import { Skeleton } from "@/components/ui/skeleton";

export function EclaimGapSkeleton() {
  return (
    <section
      role="status"
      aria-label="กำลังวิเคราะห์เคสตกหล่นส่งเบิก E-Claim"
      className="mx-auto w-full max-w-7xl space-y-5"
    >
      <span className="sr-only">กำลังวิเคราะห์เคสตกหล่นส่งเบิก E-Claim</span>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-primary/12 bg-card p-5">
        <div className="flex items-center gap-3.5">
          <Skeleton className="size-11 rounded-xl bg-primary/15" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-80 bg-primary/15" />
            <Skeleton className="h-3.5 w-96 max-w-full" />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-36 rounded-xl" />
          <Skeleton className="h-9 w-48 rounded-xl bg-primary/15" />
        </div>
      </div>

      <Skeleton className="h-36 rounded-2xl" />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="flex items-center gap-3.5 rounded-2xl border border-primary/10 bg-card p-4"
          >
            <Skeleton className="size-11 shrink-0 rounded-xl bg-primary/10" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-7 w-24 bg-primary/15" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl lg:col-span-2" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>

      <Skeleton className="h-96 rounded-2xl" />
    </section>
  );
}
