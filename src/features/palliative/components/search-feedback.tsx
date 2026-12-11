import { Skeleton } from "@/components/ui/skeleton";
import { Search } from "lucide-react";

export function SearchStart() {
  return (
    <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-primary/20 bg-card/75 px-5 py-7 text-center sm:py-9">
      <span className="mb-1 grid size-11 place-items-center rounded-xl bg-muted text-primary">
        <Search aria-hidden="true" className="size-5" />
      </span>
      <p className="font-semibold">เริ่มค้นหาผู้ป่วย</p>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        เลือกช่วงวันที่เพื่อดูรายชื่อทั้งหมดในช่วงนั้น หรือระบุ HN หรือชื่อเพื่อค้นหารายบุคคล
      </p>
    </div>
  );
}

export function SearchResultsSkeleton() {
  return (
    <div className="@container overflow-hidden rounded-2xl border border-primary/10 bg-card">
      <p role="status" className="sr-only">กำลังค้นหาผู้ป่วยใน HOSxP</p>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
        <div className="space-y-2">
          <Skeleton className="h-5 w-28 bg-primary/15" />
          <Skeleton className="h-4 w-36" />
        </div>
        <Skeleton className="h-8 w-44" />
      </div>
      <div className="space-y-3 px-3 pb-3 @min-[51rem]:divide-y @min-[51rem]:space-y-0 @min-[51rem]:border-t @min-[51rem]:px-0 @min-[51rem]:pb-0">
        {[0, 1, 2].map((row) => (
          <div key={row} className="grid grid-cols-2 gap-3 rounded-xl border p-3 @min-[51rem]:grid-cols-6 @min-[51rem]:items-center @min-[51rem]:rounded-none @min-[51rem]:border-x-0 @min-[51rem]:border-y-0 @min-[51rem]:px-5 @min-[51rem]:py-4">
            <div className="col-span-2 space-y-2 @min-[51rem]:col-span-1">
              <Skeleton className="h-4 w-32 max-w-full" />
              <Skeleton className="h-3 w-18" />
            </div>
            {[0, 1, 2, 3].map((field) => <Skeleton key={field} className="h-5 w-20 max-w-full" />)}
            <Skeleton className="col-span-2 h-8 @min-[51rem]:col-span-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
