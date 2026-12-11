import { Skeleton } from "@/components/ui/skeleton";
import { getSearchMonths } from "@/features/palliative/lib/search-dates";
import { ScanLine } from "lucide-react";
import { io } from "next/cache";
import { CtScanForm } from "./ct-scan-form";

export async function CtScanView() {
  await io();
  const months = getSearchMonths();

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:min-h-36 sm:px-7 sm:py-6">
        <span className="mb-3 grid size-9 place-items-center rounded-xl bg-accent/12 text-accent">
          <ScanLine aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
          รายงาน CT Scan
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          ตรวจสอบรายการส่งตรวจเอกซเรย์คอมพิวเตอร์ (CT Scan) จาก HOSxP
          แยกตามช่วงวันที่และสิทธิการรักษา พร้อมสรุปมูลค่าค่าใช้จ่ายและส่งออก CSV
        </p>
      </header>
      <CtScanForm months={months} />
    </section>
  );
}

export function CtScanSkeleton() {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      <p role="status" className="sr-only">
        กำลังโหลดหน้ารายงาน CT Scan
      </p>
      <div className="rounded-2xl border border-primary/10 bg-card p-5 sm:min-h-36 sm:px-7 sm:py-6">
        <Skeleton className="mb-3 size-9 rounded-xl bg-accent/15" />
        <Skeleton className="h-8 w-52 max-w-full bg-primary/15" />
        <Skeleton className="mt-2 h-5 w-xl max-w-full" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-8 rounded-lg bg-primary/10" />
            <Skeleton className="h-5 w-36" />
          </div>
          <Skeleton className="h-7 w-24" />
        </div>
        <div className="grid items-end gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(17rem,1.6fr)_minmax(0,1.15fr)_auto]">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-13 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-36" />
            <div className="grid h-13 grid-cols-2 divide-x divide-primary/15 rounded-xl border border-primary/15 bg-muted/30">
              <div className="grid content-center gap-1.5 px-3">
                <Skeleton className="h-2 w-14" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="grid content-center gap-1.5 px-3">
                <Skeleton className="h-2 w-14" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-13 rounded-xl" />
          </div>
          <Skeleton className="h-13 rounded-xl bg-primary/15 sm:col-span-2 xl:col-span-1 xl:w-24" />
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-primary/10 bg-muted/25 px-4 py-3 sm:px-5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-7 w-16 rounded-full" />
          <Skeleton className="h-7 w-16 rounded-full" />
        </div>
      </div>
      <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-primary/20 bg-card/75 px-5 py-7 sm:py-9">
        <Skeleton className="mb-1 size-11 rounded-xl" />
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-5 w-96 max-w-full" />
      </div>
    </section>
  );
}
