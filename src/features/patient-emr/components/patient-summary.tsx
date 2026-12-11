"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Cake,
  ContactRound,
  HeartPulse,
  IdCard,
  MapPin,
  Phone,
  Printer,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { formatPatientAge, formatThaiLongDate } from "../formatters";
import type { PatientEmrPatient } from "../model";

function SummaryField({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: typeof UserRound;
  label: string;
  value: string | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-start gap-2.5 rounded-xl border border-primary/8 bg-background/55 px-3 py-2.5 transition-colors hover:bg-muted/45",
        className,
      )}
    >
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <dt className="text-[0.7rem] font-medium text-muted-foreground">
          {label}
        </dt>
        <dd className="mt-0.5 wrap-break-word text-sm leading-snug font-semibold text-foreground">
          {value || "ไม่ระบุ"}
        </dd>
      </div>
    </div>
  );
}

export function PatientSummary({
  patient,
  safetySignalCount,
}: {
  patient: PatientEmrPatient;
  safetySignalCount: number;
}) {
  return (
    <section
      aria-label="ข้อมูลผู้ป่วย"
      className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/70 via-muted/35 to-card px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25 sm:size-11">
            <HeartPulse className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="wrap-break-word text-lg font-bold tracking-tight text-foreground sm:text-xl">
                {patient.name}
              </h2>
              <span className="inline-flex rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
                HN {patient.hn}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              ตรวจสอบตัวตนและข้อมูลพื้นฐานผู้ป่วยก่อนทบทวนประวัติการรักษา
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            nativeButton={false}
            render={
              <Link
                href={`/patient-emr/home-visit-sheet?hn=${encodeURIComponent(patient.hn)}`}
              />
            }
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 rounded-xl border-primary/20 bg-primary/6 px-3 text-primary hover:bg-primary/14"
          >
            <Printer className="size-4" aria-hidden="true" />
            พิมพ์ใบส่งต่อเยี่ยมบ้าน
          </Button>
          {safetySignalCount > 0 && (
            <Button
              nativeButton={false}
              render={<a href="#patient-safety-signals" />}
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-xl border-destructive/25 bg-destructive/5 px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <ShieldAlert className="size-4" aria-hidden="true" />
              แพ้ยา / ADR ({safetySignalCount})
            </Button>
          )}
        </div>
      </header>

      <div className="p-4 sm:p-5">
        <dl className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <SummaryField
            icon={ContactRound}
            label="รหัสผู้ป่วย (HN)"
            value={patient.hn}
          />
          <SummaryField
            icon={IdCard}
            label="เลขบัตรประชาชน (ปิดบัง)"
            value={patient.cidMasked}
          />
          <SummaryField icon={UserRound} label="เพศ" value={patient.sex} />
          <SummaryField
            icon={Cake}
            label="วันเดือนปีเกิด"
            value={formatThaiLongDate(patient.birthDate)}
          />
          <SummaryField
            icon={Cake}
            label="อายุ"
            value={formatPatientAge(patient)}
          />
          <SummaryField
            icon={Phone}
            label="เบอร์โทรศัพท์"
            value={patient.phone}
          />
          <SummaryField
            icon={MapPin}
            label="ที่อยู่"
            value={patient.address}
            className="sm:col-span-2 lg:col-span-3"
          />
        </dl>
      </div>
    </section>
  );
}
