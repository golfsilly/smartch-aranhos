"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  House,
  ListFilter,
  Printer,
  UsersRound,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  PatientProfile,
  VisitNote,
  VisitNoteSkeleton,
} from "@/features/palliative/components/home-visit-details";
import type {
  HomeVisitFilter,
  PalliativePatientProfile,
} from "@/features/palliative/queries";
import type {
  RegistryHomeVisitRequest,
  RegistryHomeVisitState,
} from "../queries";

const filters = [
  { value: "all", label: "ทั้งหมด", icon: ListFilter },
  { value: "family", label: "Advance Care Planning (Z718)", icon: UsersRound },
] as const;

export function RegistryHomeVisitDialog({
  hn,
  patientName,
  visitCount,
  startDate,
  endDate,
  loadVisits,
}: {
  hn: string;
  patientName: string;
  visitCount: number;
  startDate: string;
  endDate: string;
  loadVisits: (request: RegistryHomeVisitRequest) => Promise<RegistryHomeVisitState>;
}) {
  const [{ filter, page }, setSelection] = useState<{
    filter: HomeVisitFilter;
    page: number;
  }>({ filter: "all", page: 1 });
  const [result, setResult] = useState<RegistryHomeVisitState>({
    status: "idle",
  });
  const [profile, setProfile] = useState<PalliativePatientProfile | null>(null);
  const [pending, startTransition] = useTransition();
  const latestRequest = useRef(0);
  const body = useRef<HTMLDivElement>(null);
  const logTitleId = useId();
  const loading = pending || result.status === "idle";
  const hasNextPage = result.status === "success" && result.hasNextPage;
  const displayName = profile?.fullName || patientName || "ข้อมูลผู้ป่วย";
  const displayCount = visitCount.toLocaleString("th-TH");

  function requestVisits(nextFilter: HomeVisitFilter, nextPage: number) {
    const requestId = ++latestRequest.current;
    setSelection({ filter: nextFilter, page: nextPage });
    setResult({ status: "idle" });
    body.current?.scrollTo({ top: 0 });
    startTransition(async () => {
      try {
        const response = await loadVisits({
          hn,
          startDate,
          endDate,
          filter: nextFilter,
          page: nextPage,
        });
        if (requestId === latestRequest.current) {
          if (response.status === "success") setProfile(response.patient);
          setResult(response);
        }
      } catch {
        if (requestId === latestRequest.current) {
          setResult({
            status: "error",
            message: "โหลดประวัติการเยี่ยมไม่สำเร็จ กรุณาลองใหม่",
          });
        }
      }
    });
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) requestVisits("all", 1);
        else {
          latestRequest.current += 1;
          setResult({ status: "idle" });
          setProfile(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-9 min-w-16 gap-1.5 rounded-lg border-primary/20 bg-muted/30 px-2.5 text-primary hover:bg-muted"
          />
        }
        aria-label={`ดูประวัติเยี่ยมบ้าน HN ${hn} ทั้งหมด ${displayCount} ครั้ง`}
      >
        <House aria-hidden="true" />
        <span className="font-semibold tabular-nums">{displayCount}</span>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-violet-950/40 supports-backdrop-filter:backdrop-blur-[2px]"
        className="h-[calc(100dvh-1rem)] max-w-[calc(100%-1rem)] grid-rows-[auto_auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-2xl p-0 shadow-2xl shadow-violet-950/35 sm:h-[min(48rem,calc(100dvh-3rem))] sm:max-w-[min(63rem,calc(100%-3rem))] sm:rounded-3xl motion-reduce:animate-none"
      >
        <DialogHeader className="relative isolate gap-0 overflow-hidden bg-linear-to-br from-violet-950 to-violet-800 px-4 py-4 pe-14 text-white sm:px-6 sm:py-5 sm:pe-60">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute end-0 top-0 -z-10 hidden aspect-[3/1] h-full max-w-[48%] mask-[linear-gradient(to_right,transparent,black_64%)] sm:block"
          >
            <Image
              src="/images/branding/Community-Nursing-Home-Visit-1.png"
              alt=""
              fill
              sizes="(min-width: 1024px) 360px, 290px"
              className="object-contain object-right"
            />
          </div>
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 sm:size-12 sm:rounded-2xl">
              <House aria-hidden="true" className="size-5 sm:size-6" />
            </span>
            <div className="min-w-0 space-y-1.5">
              <DialogTitle className="text-lg leading-tight font-bold tracking-tight sm:text-2xl">
                ประวัติเยี่ยมบ้าน
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-violet-100">
                <span className="min-w-0 wrap-break-word">{displayName}</span>
                <span className="inline-flex rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[0.6875rem] leading-none font-medium tracking-wide whitespace-nowrap tabular-nums">
                  HN {hn}
                </span>
              </DialogDescription>
            </div>
          </div>
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon"
                className="absolute end-3 top-3 size-9 rounded-full border border-white/20 bg-violet-950/30 text-white hover:bg-violet-950/65 hover:text-white sm:end-4 sm:top-4"
              />
            }
            aria-label="ปิดหน้าต่าง"
          >
            <X aria-hidden="true" />
          </DialogClose>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-primary/10 bg-card px-3.5 py-2.5 sm:px-6 sm:py-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              แสดงประวัติทุกช่วงวันที่ที่มีใน HOSxP
            </p>
            <Link
              href={`/patient-emr/home-visit-sheet?hn=${encodeURIComponent(hn)}`}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-primary/20 bg-primary/8 px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <Printer aria-hidden="true" className="size-3.5" />
              พิมพ์ใบส่งต่อเยี่ยมบ้าน
            </Link>
          </div>
          <div
            role="group"
            aria-label="ประเภทการเยี่ยม"
            className="inline-flex max-w-full flex-wrap gap-0.5 rounded-xl border border-primary/10 bg-muted/45 p-0.5"
          >
            {filters.map(({ value, label, icon: Icon }) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant="ghost"
                aria-pressed={filter === value}
                disabled={pending}
                onClick={() => requestVisits(value, 1)}
                className="h-8 gap-1.5 rounded-lg px-2.5 text-muted-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm"
              >
                <Icon aria-hidden="true" /> {label}
              </Button>
            ))}
          </div>
        </div>

        <div
          ref={body}
          className="min-h-0 overflow-y-auto overscroll-contain bg-muted/25 px-3.5 py-4 sm:px-6 sm:py-5"
        >
          <div className="grid items-start gap-4 md:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-5">
            {(profile || loading) && (
              <div className="md:sticky md:top-0">
                <PatientProfile patient={profile ?? undefined} />
              </div>
            )}
            <section
              aria-labelledby={logTitleId}
              className={`min-w-0 space-y-3 ${!profile && !loading ? "md:col-span-2" : ""}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-0.5">
                <h3 id={logTitleId} className="text-sm font-semibold sm:text-base">
                  บันทึกการเยี่ยม
                </h3>
                {!loading &&
                  result.status === "success" &&
                  result.visits.length > 0 && (
                    <p role="status" className="text-xs text-muted-foreground">
                      {result.visits.length} รายการในหน้านี้
                    </p>
                  )}
              </div>
              {loading ? (
                <div>
                  <p role="status" className="sr-only">
                    กำลังโหลดประวัติเยี่ยมบ้าน
                  </p>
                  <VisitNoteSkeleton />
                </div>
              ) : result.status === "error" ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-4">
                  <p role="alert" className="flex items-start gap-2 text-destructive">
                    <CircleAlert
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />{" "}
                    {result.message}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => requestVisits(filter, page)}
                  >
                    ลองอีกครั้ง
                  </Button>
                </div>
              ) : result.visits.length > 0 ? (
                result.visits.map((visit) => (
                  <VisitNote key={visit.vn} visit={visit} />
                ))
              ) : (
                <p
                  role="status"
                  className="flex items-start gap-2 rounded-2xl border border-dashed border-primary/20 bg-card p-4 text-muted-foreground"
                >
                  <CalendarDays
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  {page > 1
                    ? "ไม่มีบันทึกการเยี่ยมในหน้าที่เลือก"
                    : "ไม่พบบันทึกการเยี่ยมสำหรับประเภทนี้"}
                </p>
              )}
            </section>
          </div>
        </div>

        <DialogFooter className="m-0 flex-row flex-wrap items-center justify-between gap-2 border-primary/10 bg-card px-3.5 py-3 sm:justify-between sm:px-6">
          <div
            role="group"
            aria-label="เปลี่ยนหน้าประวัติเยี่ยมบ้าน"
            className="flex min-w-0 items-center gap-1.5"
          >
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="หน้าก่อนหน้า"
              disabled={loading || page === 1}
              onClick={() => requestVisits(filter, page - 1)}
              className="size-9"
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="px-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums">
              หน้า {page}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="หน้าถัดไป"
              disabled={loading || !hasNextPage}
              onClick={() => requestVisits(filter, page + 1)}
              className="size-9"
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <DialogClose render={<Button className="h-9 rounded-xl px-4" />}>
            ปิดหน้าต่าง
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
