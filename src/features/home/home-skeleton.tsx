import { Skeleton } from "@/components/ui/skeleton";

export function HomeSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-14 px-4 pt-5 pb-16 sm:space-y-20 sm:px-8 sm:pt-8 sm:pb-24">
      <p role="status" className="sr-only">
        กำลังโหลดหน้าแรก Smart Community Health
      </p>

      {/* Hero Skeleton */}
      <div className="overflow-hidden rounded-[2rem] border border-primary/10 bg-muted/45 lg:flex lg:min-h-[30rem] lg:items-center">
        <div className="w-full max-w-2xl space-y-5 px-6 pt-9 pb-7 sm:px-10 lg:w-[56%] lg:px-12 lg:py-14 xl:px-14">
          <Skeleton className="h-7 w-72 rounded-full bg-primary/10" />
          <div className="space-y-3">
            <Skeleton className="h-10 w-64 bg-primary/12 lg:h-14 lg:w-80" />
            <Skeleton className="h-10 w-52 bg-primary/18 lg:h-14 lg:w-72" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-full max-w-md" />
            <Skeleton className="h-3.5 w-5/6 max-w-sm" />
          </div>
          <div className="flex flex-wrap gap-3 pt-1">
            <Skeleton className="h-12 w-44 rounded-full bg-primary/20" />
            <Skeleton className="h-12 w-44 rounded-full" />
          </div>
        </div>
        <Skeleton className="h-60 rounded-none bg-primary/10 sm:h-76 lg:h-auto lg:flex-1 lg:self-stretch" />
      </div>

      {/* 4 Pillars Skeleton */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="space-y-3 rounded-2xl border border-primary/10 bg-card p-5"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="size-11 rounded-xl bg-primary/10" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
            <Skeleton className="h-4 w-36 bg-primary/12" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>

      {/* Bento Showcase Skeleton */}
      <div className="space-y-5">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-8 w-72 bg-primary/12" />
        </div>
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-3xl lg:col-span-7" />
          <div className="grid gap-4 lg:col-span-5">
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
          </div>
        </div>
      </div>

      {/* Registries Grid Skeleton */}
      <div className="space-y-5">
        <Skeleton className="h-8 w-72 bg-primary/12" />
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <Skeleton key={item} className="h-32 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
