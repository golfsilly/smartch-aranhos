import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Building2, CalendarDays, Check, ClipboardCheck, IdCard, MapPin, Phone, Pill, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { formatBuddhistDate } from "@/lib/dates";
import type { PalliativeHomeVisit, PalliativePatientProfile } from "../queries";

function Detail({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 space-y-1 ${className}`}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="wrap-break-word leading-relaxed">{children ?? "–"}</dd>
    </div>
  );
}

export function PatientProfile({ patient }: { patient?: PalliativePatientProfile }) {
  const telHref = patient?.phone?.replace(/[^\d+]/g, "") ?? "";
  const phoneNode = patient?.phone
    ? telHref
      ? (
          <a href={`tel:${telHref}`} className="font-medium tabular-nums hover:text-primary hover:underline">
            {patient.phone}
          </a>
        )
      : <span className="tabular-nums">{patient.phone}</span>
    : null;

  const fields = patient && [
    { label: "เลขบัตรประชาชน", value: patient.cid, icon: IdCard, spanFull: false },
    { label: "เบอร์โทร", value: phoneNode, icon: Phone, spanFull: false },
    { label: "รพ.สต.", value: patient.healthCenter, icon: Building2, spanFull: true },
    { label: "ที่อยู่", value: patient.address, icon: MapPin, spanFull: true },
  ];

  return (
    <section className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm">
      <h3 className="flex items-center gap-2 border-b border-primary/10 bg-muted/50 px-3.5 py-2.5 text-xs font-semibold sm:px-4 sm:text-sm">
        <UserRound aria-hidden="true" className="size-4 text-primary" /> ข้อมูลผู้ป่วย
      </h3>
      <dl className="grid grid-cols-2 gap-3 p-3.5 sm:p-4 md:grid-cols-1 md:gap-4">
        {fields ? fields.map(({ label, value, icon: Icon, spanFull }) => (
          <div key={label} className={`flex min-w-0 gap-2 ${spanFull ? "col-span-2 md:col-span-1" : ""}`}>
            <Icon aria-hidden="true" className="mt-0.5 hidden size-3.5 shrink-0 text-primary md:block" />
            <Detail label={label} className="text-xs sm:text-sm">{value || "–"}</Detail>
          </div>
        )) : (
          <>
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="col-span-2 h-8 w-full md:col-span-1" />
            <Skeleton className="col-span-2 h-8 w-full md:col-span-1" />
          </>
        )}
      </dl>
    </section>
  );
}

export function VisitNote({ visit }: { visit: PalliativeHomeVisit }) {
  const scores = [
    { label: "PPS", value: visit.scores.pps },
    { label: "PS", value: visit.scores.ps },
    { label: "เตียง", value: visit.scores.bed },
    { label: "BI", value: visit.scores.bi },
  ];

  const vitals = visit.vitals
    ? [
        { label: "PR", value: visit.vitals.pulse },
        { label: "RR", value: visit.vitals.rr },
        { label: "BP", value: visit.vitals.bp },
      ].filter((item): item is { label: string; value: string } => Boolean(item.value))
    : [];
  const medications = visit.medications ?? [];

  return (
    <article className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm">
      <header className="flex items-center gap-2.5 border-b border-primary/10 bg-linear-to-r from-muted/75 to-card px-3.5 py-3 sm:gap-3 sm:px-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary sm:size-10">
          <CalendarDays aria-hidden="true" className="size-4 sm:size-5" />
        </span>
        <div className="min-w-0">
          <h4 className="font-semibold leading-snug">
            {visit.visitDate ? <time dateTime={visit.visitDate}>{formatBuddhistDate(visit.visitDate)}</time> : "ไม่ระบุวันที่ออกเยี่ยม"}
          </h4>
          <p className="mt-0.5 wrap-break-word text-xs text-muted-foreground">
            เจ้าหน้าที่ {visit.staffName || "–"}
          </p>
        </div>
      </header>

      <div className="space-y-4 p-3.5 sm:p-4">
        <dl aria-label="คะแนนที่บันทึก" className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {scores.map(({ label, value }) => (
            <div key={label} className="min-w-0 rounded-lg bg-muted/55 px-1.5 py-2 text-center sm:rounded-xl">
              <dt className="text-[0.6875rem] font-medium text-muted-foreground sm:text-xs">{label}</dt>
              <dd className="mt-0.5 wrap-break-word font-bold text-primary tabular-nums sm:text-base">{value ?? "–"}</dd>
            </div>
          ))}
        </dl>
        {vitals.length > 0 && (
          <dl aria-label="สัญญาณชีพ" className="flex flex-wrap gap-2">
            {vitals.map(({ label, value }) => (
              <div key={label} className="inline-flex items-center gap-1.5 rounded-lg border border-primary/10 bg-background px-2.5 py-1.5 text-xs">
                <Activity aria-hidden="true" className="size-3.5 text-primary" />
                <dt className="font-medium text-muted-foreground">{label}</dt>
                <dd className="font-semibold text-foreground tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <dl className="space-y-3 whitespace-pre-wrap">
          <Detail label="อาการสำคัญ">{visit.chiefComplaint || "–"}</Detail>
          <Detail label="อาการปัจจุบัน">{visit.history || "–"}</Detail>
        </dl>
        {medications.length > 0 && (
          <div className="space-y-2 border-t border-primary/10 pt-3">
            <h5 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <Pill aria-hidden="true" className="size-3.5 text-primary" /> หัตถการ / ยาที่ได้รับ
            </h5>
            <ul role="list" className="space-y-1.5">
              {medications.map((med, index) => (
                <li key={`${med.name}-${index}`} className="rounded-lg bg-muted/45 px-2.5 py-1.5 text-xs">
                  <span className="font-medium text-foreground">{med.name}</span>
                  {med.usage && <span className="ms-1.5 text-muted-foreground">· วิธีใช้: {med.usage}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {visit.activities.length > 0 && (
          <div className="space-y-2 border-t border-primary/10 pt-3">
            <h5 className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <ClipboardCheck aria-hidden="true" className="size-3.5 text-primary" /> กิจกรรมการเยี่ยม
            </h5>
            <ul role="list" className="flex flex-wrap gap-1.5">
              {visit.activities.map((activity) => (
                <li key={activity} className="inline-flex min-w-0 items-start gap-1.5 rounded-lg bg-muted/60 px-2 py-1 text-xs">
                  <Check aria-hidden="true" className="mt-0.5 size-3 shrink-0 text-primary" />
                  <span className="min-w-0 wrap-break-word">{activity}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </article>
  );
}

export function VisitNoteSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
      <div className="flex items-center gap-3 border-b border-primary/10 bg-muted/40 px-4 py-3">
        <Skeleton className="size-9 rounded-xl bg-primary/10" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-24 bg-primary/10" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
      <div className="space-y-4 p-3.5 sm:p-4">
        <div className="grid grid-cols-4 gap-2">
          {["PPS", "PS", "เตียง", "BI"].map((label) => <Skeleton key={label} className="h-12 rounded-xl" />)}
        </div>
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>
  );
}
