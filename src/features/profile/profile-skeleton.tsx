import { Skeleton } from "@/components/ui/skeleton";

export function ProfileSkeleton() {
  return (
    <section className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
      <p role="status" className="sr-only">กำลังโหลดโปรไฟล์</p>
      <div className="flex items-center gap-4 rounded-2xl border border-primary/15 bg-card px-4 py-5 sm:px-6 sm:py-6">
        <Skeleton className="size-11 shrink-0 rounded-xl bg-primary/10 sm:size-13" />
        <div className="min-w-0 space-y-2">
          <Skeleton className="h-7 w-40 max-w-full sm:h-9" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.45fr)]">
        <div className="rounded-2xl border border-primary/15 bg-card">
          <div className="border-b border-primary/10 px-4 py-4 sm:px-5"><Skeleton className="h-5 w-28" /></div>
          <div className="grid justify-items-center gap-3 px-4 pt-6 pb-5">
            <Skeleton className="size-28 rounded-full" />
            <Skeleton className="mt-2 h-9 w-24" />
            <Skeleton className="h-4 w-48 max-w-full" />
          </div>
        </div>
        <div className="rounded-2xl border border-primary/15 bg-card">
          <div className="border-b border-primary/10 px-4 py-4 sm:px-5"><Skeleton className="h-5 w-28" /></div>
          <div className="space-y-5 p-4 sm:p-5">
            <div className="space-y-1.5"><Skeleton className="h-5 w-24" /><Skeleton className="h-11 rounded-xl" /></div>
            <Skeleton className="h-32 rounded-xl" />
            <div className="space-y-3">
              <Skeleton className="h-5 w-44" />
              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1, 2, 3].map((field) => (
                  <div key={field} className="space-y-1.5">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-11 rounded-xl" />
                  </div>
                ))}
                <Skeleton className="h-13 rounded-xl" />
              </div>
            </div>
          </div>
          <div className="flex justify-end border-t border-primary/10 px-4 py-3 sm:px-5"><Skeleton className="h-10 w-full rounded-xl sm:w-32" /></div>
        </div>
      </div>
    </section>
  );
}
