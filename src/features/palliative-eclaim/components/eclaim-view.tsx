import { Skeleton } from "@/components/ui/skeleton";
import { CircleAlert, FileCheck2 } from "lucide-react";
import { getPalliativeEclaimData } from "../queries";
import { EclaimDashboard } from "./eclaim-dashboard";

export async function EclaimView() {
  const data = await getPalliativeEclaimData().catch(() => null);

  if (!data) {
    return (
      <section className="mx-auto w-full max-w-7xl space-y-5">
        <header className="rounded-2xl border border-primary/15 bg-linear-to-br from-muted via-card to-card p-5 sm:p-6">
          <span className="inline-flex items-center gap-2 rounded-xl bg-healthcare/12 px-3 py-1.5 text-xs font-semibold text-healthcare">
            <FileCheck2 aria-hidden="true" className="size-4" />
            Palliative Care · E-Claim Reimbursement
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
            ทะเบียนผู้ป่วยส่งเบิก E-Claim ที่ได้รับเงินแล้ว
          </h1>
        </header>

        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-destructive/25 bg-destructive/5 p-5 text-sm text-destructive"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">
              ไม่สามารถอ่านข้อมูลจากตาราง rcmdb.repeclaim ได้ในขณะนี้
            </p>
            <p className="text-xs leading-relaxed text-destructive/85">
              กรุณาตรวจสอบการเชื่อมต่อฐานข้อมูล RCM / E-Claim (ตัวแปร{" "}
              <code className="rounded bg-destructive/10 px-1 py-0.5">
                RCM_DB_HOST
              </code>
              ,{" "}
              <code className="rounded bg-destructive/10 px-1 py-0.5">
                RCM_DB_NAME
              </code>
              ) หรือสิทธิ์การเข้าถึงตาราง{" "}
              <code className="rounded bg-destructive/10 px-1 py-0.5">
                rcmdb.repeclaim
              </code>{" "}
              บนเซิร์ฟเวอร์ฐานข้อมูล
            </p>
          </div>
        </div>
      </section>
    );
  }

  return <EclaimDashboard data={data} />;
}

export function EclaimSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="กำลังโหลดทะเบียนผู้ป่วยส่งเบิก E-Claim ที่ได้รับเงินแล้ว"
      className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6"
    >
      <p role="status" className="sr-only">
        กำลังโหลดทะเบียนผู้ป่วยส่งเบิก E-Claim ที่ได้รับเงินแล้ว
      </p>

      <div className="rounded-2xl border border-primary/15 bg-card p-5 sm:p-6">
        <div className="space-y-2.5">
          <Skeleton className="h-6 w-56 rounded-xl" />
          <Skeleton className="h-8 w-96 max-w-full" />
          <Skeleton className="h-4 w-[32rem] max-w-full" />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex items-center gap-3.5 rounded-2xl border border-primary/15 bg-card p-4"
          >
            <Skeleton className="size-11 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-6 w-24" />
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-primary/15 bg-card p-5">
        <Skeleton className="mb-4 h-5 w-72 max-w-full" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>

      <div className="rounded-2xl border border-primary/15 bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-10 w-72 max-w-full rounded-xl" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-24 rounded-xl" />
          </div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </section>
  );
}
