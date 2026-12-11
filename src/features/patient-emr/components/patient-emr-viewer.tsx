"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CheckCircle2,
  CircleAlert,
  FileHeart,
  ListFilter,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useActionState, useState } from "react";
import { searchPatientEmr, type PatientEmrActionState } from "../actions";
import type { PatientEmrData } from "../model";
import { PatientSafetySignals } from "./patient-safety-signals";
import { PatientSearchMatches } from "./patient-search-matches";
import { PatientSummary } from "./patient-summary";
import { PatientVisitDetails } from "./patient-visit-details";
import { VisitNavigator } from "./visit-navigator";

const initialState: PatientEmrActionState = {
  status: "idle",
  message: "",
  data: null,
  matches: [],
};

const inputClass =
  "h-13 w-full min-w-0 rounded-xl border border-primary/15 bg-card ps-10 pe-3 text-base outline-none transition-colors hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 sm:text-sm";

function EmrLoadingSkeleton() {
  return (
    <div className="space-y-5" role="status">
      <p className="sr-only">กำลังดึงข้อมูลเวชระเบียนผู้ป่วยจาก HOSxP</p>
      <div className="rounded-2xl border border-primary/10 bg-card p-5">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 rounded-xl bg-primary/15" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-52 bg-primary/15" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
        </div>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-14 rounded-xl" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="space-y-2 rounded-2xl border border-primary/10 bg-card p-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <div className="space-y-4 rounded-2xl border border-primary/10 bg-card p-5">
          <Skeleton className="h-7 w-48 bg-primary/15" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

function PatientEmrResults({ data }: { data: PatientEmrData }) {
  const [selectedVn, setSelectedVn] = useState<string | null>(
    () => data.visits[0]?.vn ?? null,
  );
  const selectedVisit = data.visits.find((visit) => visit.vn === selectedVn);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PatientSummary
        patient={data.patient}
        safetySignalCount={data.safetySignals.length}
      />

      {data.visits.length > 0 && (
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(17.5rem,19.5rem)_minmax(0,1fr)] xl:gap-5">
          <VisitNavigator
            visits={data.visits}
            selectedVn={selectedVn}
            onSelect={setSelectedVn}
          />
          {selectedVisit && (
            <PatientVisitDetails
              key={selectedVisit.vn}
              visit={selectedVisit}
              detail={
                data.visitDetails[selectedVisit.vn] ?? {
                  screening: null,
                  labs: [],
                  xrays: [],
                  diagnoses: [],
                }
              }
            />
          )}
        </div>
      )}

      <PatientSafetySignals signals={data.safetySignals} />

      {!data.visits.length && !data.safetySignals.length && (
        <section className="rounded-2xl border border-dashed border-primary/20 bg-card p-10 text-center">
          <CheckCircle2
            className="mx-auto size-8 text-primary"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-foreground">
            ยังไม่พบประวัติการรับบริการหรือประวัติแพ้ยา / ADR ของผู้ป่วยรายนี้
          </p>
        </section>
      )}
    </div>
  );
}

export function PatientEmrViewer({
  initialQuery = "",
  initialState: seededState,
}: {
  initialQuery?: string;
  initialState?: PatientEmrActionState;
}) {
  const [state, formAction, pending] = useActionState(
    searchPatientEmr,
    seededState ?? initialState,
  );

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      {/* SmartCH Hero Header */}
      <header className="relative isolate overflow-hidden rounded-2xl border border-primary/10 bg-linear-to-br from-muted via-card to-card p-5 sm:px-7 sm:py-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="mb-3 grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <FileHeart aria-hidden="true" className="size-5" />
            </span>
            <h1 className="text-[1.6rem] leading-tight font-bold tracking-tight sm:text-3xl">
              เวชระเบียนผู้ป่วย (Patient EMR)
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              ค้นหาข้อมูลผู้ป่วยจาก HOSxP แบบ Read-only เพื่อทบทวนประวัติการรับบริการ
              คัดกรอง รายการยา ผล LAB, X-ray, วินิจฉัย และประวัติแพ้ยา / ADR
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-healthcare/25 bg-healthcare/10 px-3 py-1 text-xs font-semibold text-healthcare">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            Read-only HOSxP
          </span>
        </div>
      </header>

      {/* SmartCH Search Card */}
      <form
        action={formAction}
        aria-labelledby="emr-search-title"
        className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-[0_10px_32px_-24px] shadow-primary/40"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3 sm:px-5">
          <h2
            id="emr-search-title"
            className="flex items-center gap-2.5 text-sm font-semibold sm:text-base"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <ListFilter aria-hidden="true" className="size-4" />
            </span>
            ค้นหาเวชระเบียนผู้ป่วย
          </h2>
          <span className="text-xs text-muted-foreground">
            รองรับ HN · เลขบัตรประชาชน 13 หลัก · ชื่อ-นามสกุล
          </span>
        </div>

        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:p-5">
          <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-medium">
            ระบุข้อมูลผู้ป่วย
            <span className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                name="query"
                type="text"
                defaultValue={initialQuery}
                autoComplete="off"
                required
                maxLength={100}
                placeholder="เช่น 0012345, เลขบัตร 13 หลัก, หรือชื่อ-นามสกุล"
                className={inputClass}
              />
            </span>
          </label>
          <Button
            type="submit"
            size="lg"
            disabled={pending}
            className="h-13 gap-2 rounded-xl px-6 shadow-md shadow-primary/20 sm:min-w-40"
          >
            <Search aria-hidden="true" className="size-4" />
            {pending ? "กำลังค้นหา…" : "เปิดเวชระเบียน"}
          </Button>
        </div>
      </form>

      {state.status === "error" && !pending && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{state.message}</span>
        </div>
      )}

      {pending && <EmrLoadingSkeleton />}

      {!pending && state.status === "matches" && (
        <PatientSearchMatches
          matches={state.matches}
          formAction={formAction}
          pending={pending}
        />
      )}

      {!pending && state.status === "success" && (
        <PatientEmrResults key={state.data.patient.hn} data={state.data} />
      )}

      {!pending && state.status === "idle" && (
        <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-primary/20 bg-card/75 px-5 py-8 text-center sm:py-10">
          <span className="mb-1 grid size-11 place-items-center rounded-xl bg-muted text-primary">
            <FileHeart aria-hidden="true" className="size-5" />
          </span>
          <p className="font-semibold">เริ่มค้นหาเวชระเบียนผู้ป่วย</p>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            กรอก HN, เลขบัตรประชาชน 13 หลัก หรือชื่อ-นามสกุล
            เพื่อเปิดดูประวัติการรับบริการ 10 ครั้งล่าสุด ผล LAB, X-ray,
            รายการยา และประวัติแพ้ยา
          </p>
        </div>
      )}
    </section>
  );
}
