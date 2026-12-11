import { Skeleton } from "@/components/ui/skeleton";

export function PatientEmrSkeleton() {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <p role="status" className="sr-only">
        กำลังโหลดหน้าเวชระเบียนผู้ป่วย (Patient EMR)
      </p>
      <div className="rounded-2xl border border-primary/10 bg-card p-5 sm:px-7 sm:py-6">
        <Skeleton className="mb-3 size-9 rounded-xl bg-primary/15" />
        <Skeleton className="h-8 w-80 max-w-full bg-primary/15" />
        <Skeleton className="mt-2 h-5 w-xl max-w-full" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-lg bg-primary/10" />
            <Skeleton className="h-5 w-40" />
          </div>
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:p-5">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-13 rounded-xl" />
          </div>
          <Skeleton className="h-13 rounded-xl bg-primary/15 sm:w-40" />
        </div>
      </div>
      <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-primary/20 bg-card/75 px-5 py-8 sm:py-10">
        <Skeleton className="mb-1 size-11 rounded-xl" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
    </section>
  );
}
