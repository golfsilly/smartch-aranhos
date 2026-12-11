import { Skeleton } from "@/components/ui/skeleton";

export function HomeVisitSheetSkeleton() {
  return (
    <section
      role="status"
      aria-label="กำลังจัดเตรียมใบส่งต่อเยี่ยมบ้าน"
      className="mx-auto w-full max-w-4xl space-y-4"
    >
      <span className="sr-only">กำลังจัดเตรียมใบส่งต่อเยี่ยมบ้าน</span>
      <Skeleton className="h-28 rounded-2xl" />
      <div className="space-y-4 rounded-2xl border border-primary/12 bg-card p-6">
        <div className="flex justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-6 w-80 bg-primary/15" />
          </div>
          <Skeleton className="h-14 w-32 rounded-xl" />
        </div>
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-14 rounded-xl" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-36 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
        <Skeleton className="h-44 rounded-xl" />
      </div>
    </section>
  );
}
