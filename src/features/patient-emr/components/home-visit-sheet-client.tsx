"use client";

import { Button } from "@/components/ui/button";
import { recordClientAuditEvent } from "@/lib/audit/actions";
import { formatBuddhistDate } from "@/lib/dates";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Eye,
  EyeOff,
  FileHeart,
  House,
  Phone,
  Pill,
  Printer,
  Search,
  ShieldAlert,
  Stethoscope,
  TestTube2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { formatPatientAge, formatThaiLongDate } from "../formatters";
import type { HomeVisitSheetData } from "../home-visit-sheet-queries";

export function HomeVisitSheetClient({
  data,
  initialHn,
  staffName,
}: {
  data: HomeVisitSheetData | null;
  initialHn: string;
  staffName: string;
}) {
  const router = useRouter();
  const [hnInput, setHnInput] = useState(initialHn);
  const [showFullCid, setShowFullCid] = useState(false);
  const [referralNote, setReferralNote] = useState("");
  const [referralReason, setReferralReason] = useState(
    "ติดตามอาการต่อเนื่อง ประเมินอาการปวด (Pain/PPS) ตรวจสอบการรับประทานยา และดูแลผู้ดูแลที่บ้าน",
  );

  function handleLookup(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = hnInput.trim();
    if (!cleaned) {
      toast.error("กรุณาระบุเลข HN ผู้ป่วย");
      return;
    }
    router.push(
      `/patient-emr/home-visit-sheet?hn=${encodeURIComponent(cleaned)}`,
    );
  }

  function handlePrint() {
    if (!data) return;
    void recordClientAuditEvent({
      action: "home_visit_print",
      resource: "home-visit-sheet",
      targetHn: data.emr.patient.hn,
      targetLabel: data.emr.patient.name,
      detail: `พิมพ์ใบส่งต่อเยี่ยมบ้าน รพ.สต.${data.healthCenter ? ` (${data.healthCenter})` : ""}${showFullCid ? " · แสดง CID เต็ม" : ""}`,
    });
    toast.success(
      "เปิดหน้าต่างพิมพ์ใบส่งต่อเยี่ยมบ้าน (A4) และบันทึก Audit Log แล้ว",
    );
    window.print();
  }

  if (!data) {
    return (
      <section className="mx-auto w-full max-w-3xl space-y-5">
        <div className="rounded-2xl border border-primary/15 bg-card p-6 shadow-xs">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Printer className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-lg font-bold text-foreground">
                พิมพ์ใบสรุปข้อมูลส่งต่อเยี่ยมบ้าน (รพ.สต.)
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                ระบุเลข HN เพื่อดึงข้อมูลประวัติการรักษา ยาล่าสุด ผล Lab
                ประวัติแพ้ยา และบันทึกเยี่ยมบ้านจาก HOSxP จัดรูปแบบพร้อมพิมพ์ A4
              </p>
            </div>
          </div>

          <form onSubmit={handleLookup} className="mt-5 flex flex-wrap gap-2.5">
            <input
              type="text"
              value={hnInput}
              onChange={(e) => setHnInput(e.target.value)}
              placeholder="ระบุเลข HN เช่น 000123456"
              aria-label="เลข HN ผู้ป่วย"
              className="h-11 min-w-52 flex-1 rounded-xl border border-primary/20 bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring"
            />
            <Button type="submit" className="h-11 gap-2 rounded-xl px-5">
              <Search className="size-4" aria-hidden="true" />
              สร้างใบส่งต่อเยี่ยมบ้าน
            </Button>
          </form>

          {initialHn && (
            <p
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/8 px-3.5 py-2.5 text-xs font-medium text-destructive"
            >
              <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
              ไม่พบข้อมูลผู้ป่วย HN &ldquo;{initialHn}&rdquo; ในฐานข้อมูล HOSxP
            </p>
          )}
        </div>
      </section>
    );
  }

  const { emr } = data;
  const { patient, safetySignals, visits, visitDetails } = emr;
  const latestVisit = visits[0] ?? null;
  const latestDetail = latestVisit
    ? (visitDetails[latestVisit.vn] ?? null)
    : null;
  const latestScreening = latestDetail?.screening ?? null;
  const latestDiagnoses = latestDetail?.diagnoses ?? [];
  const latestMedications = latestVisit?.medications ?? [];

  // Prioritize abnormal / critical labs from latest visits
  const labItems = (() => {
    for (const v of visits) {
      const labs = visitDetails[v.vn]?.labs ?? [];
      if (labs.length > 0) {
        return {
          visitDate: v.date,
          items: [...labs]
            .sort((a, b) => {
              const scoreA = (a.critical ? 2 : 0) + (a.abnormal ? 1 : 0);
              const scoreB = (b.critical ? 2 : 0) + (b.abnormal ? 1 : 0);
              return scoreB - scoreA;
            })
            .slice(0, 12),
        };
      }
    }
    return { visitDate: null, items: [] };
  })();

  const displayedCid =
    showFullCid && data.cidFull
      ? data.cidFull
      : (patient.cidMasked ?? "ไม่ระบุ");

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4">
      {/* Non-printable Control Bar */}
      <div className="space-y-3 rounded-2xl border border-primary/15 bg-card p-4 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              nativeButton={false}
              render={
                <Link
                  href={`/patient-emr?q=${encodeURIComponent(patient.hn)}`}
                />
              }
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-xl"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              กลับไปเวชระเบียน EMR
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowFullCid((prev) => !prev)}
              disabled={!data.cidFull}
              className="h-9 gap-1.5 rounded-xl"
            >
              {showFullCid ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
              {showFullCid ? "ปิดบังเลขบัตร ปชช." : "แสดงเลขบัตร ปชช. เต็ม"}
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={handlePrint}
            className="h-9 gap-2 rounded-xl px-4"
          >
            <Printer className="size-4" aria-hidden="true" />
            พิมพ์ / บันทึก PDF (A4)
          </Button>
        </div>

        <div className="grid gap-3 border-t border-primary/10 pt-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label
              htmlFor="sheet-reason"
              className="block text-xs font-semibold text-muted-foreground"
            >
              วัตถุประสงค์การส่งต่อเยี่ยมบ้าน (แก้ไขก่อนพิมพ์ได้)
            </label>
            <input
              id="sheet-reason"
              type="text"
              value={referralReason}
              onChange={(e) => setReferralReason(e.target.value)}
              className="h-9 w-full rounded-xl border border-primary/15 bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor="sheet-note"
              className="block text-xs font-semibold text-muted-foreground"
            >
              คำสั่ง / ข้อควรระวังเพิ่มเติมจากผู้ส่งต่อ
            </label>
            <input
              id="sheet-note"
              type="text"
              value={referralNote}
              onChange={(e) => setReferralNote(e.target.value)}
              placeholder="เช่น เฝ้าระวังระดับออกซิเจน, ดูแลสาย NG / Foley, ประสานรับยา Morphine..."
              className="h-9 w-full rounded-xl border border-primary/15 bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <article className="home-visit-print-sheet rounded-2xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm sm:p-8 print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Letterhead */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-800 pb-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold tracking-wide text-slate-600">
              โรงพยาบาลอรัญประเทศ · กลุ่มงานการพยาบาลชุมชน (Smart Community
              Health)
            </p>
            <h1 className="text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
              ใบสรุปข้อมูลผู้ป่วยส่งต่อเยี่ยมบ้าน (Home Visit Referral Summary)
            </h1>
            <p className="text-xs text-slate-600">
              ข้อมูลอ้างอิงจากระบบ HOSxP · วันที่พิมพ์:{" "}
              <strong>{formatBuddhistDate(data.printedDate)}</strong>
            </p>
          </div>
          <div className="rounded-lg border-2 border-slate-900 px-3 py-1.5 text-right">
            <p className="text-lg font-extrabold tracking-tight text-slate-950 tabular-nums">
              HN {patient.hn}
            </p>
          </div>
        </header>

        {/* Section 1: Patient Profile */}
        <section className="mt-4 space-y-2">
          <h2 className="flex items-center gap-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wide text-slate-800">
            <FileHeart className="size-3.5" aria-hidden="true" />
            1. ข้อมูลพื้นฐานผู้ป่วย
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
            <div className="col-span-2 sm:col-span-2">
              <span className="text-slate-500">ชื่อ - สกุล: </span>
              <strong className="text-sm text-slate-950">{patient.name}</strong>
              {data.deceased && (
                <span className="ms-2 rounded border border-red-400 bg-red-50 px-1.5 py-0.5 text-[0.65rem] font-bold text-red-700">
                  เสียชีวิต
                </span>
              )}
            </div>
            <div>
              <span className="text-slate-500">เพศ / อายุ: </span>
              <strong>
                {patient.sex || "-"} · {formatPatientAge(patient) || "-"}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">วันเกิด: </span>
              <strong>{formatThaiLongDate(patient.birthDate) || "-"}</strong>
            </div>
            <div>
              <span className="text-slate-500">เลขบัตร ปชช.: </span>
              <strong className="tabular-nums">{displayedCid}</strong>
            </div>
            <div>
              <span className="text-slate-500">เบอร์โทรผู้ป่วย: </span>
              <strong className="inline-flex items-center gap-1 tabular-nums">
                <Phone className="size-3 print:hidden" aria-hidden="true" />
                {patient.phone || "ไม่ระบุ"}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">รพ.สต. รับผิดชอบ: </span>
              <strong className="text-slate-950">
                {data.healthCenter || "นอกเขต / ไม่ระบุ"}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">สิทธิการรักษา: </span>
              <strong>
                {data.pttypeName || latestScreening?.coverage || "-"}
              </strong>
            </div>
            <div>
              <span className="text-slate-500">ญาติ / ผู้ติดต่อ: </span>
              <strong>
                {data.informName
                  ? `${data.informName}${data.informRelation ? ` (${data.informRelation})` : ""}${data.informPhone ? ` · ${data.informPhone}` : ""}`
                  : data.informPhone || "-"}
              </strong>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <span className="text-slate-500">ที่อยู่ปัจจุบัน: </span>
              <strong>{patient.address || "ไม่ระบุที่อยู่"}</strong>
            </div>
          </div>
        </section>

        {/* Section 2: Safety / Allergies */}
        <section className="mt-4">
          {safetySignals.length > 0 ? (
            <div className="rounded-lg border-2 border-red-600 bg-red-50/70 px-3.5 py-2.5 text-xs">
              <p className="flex items-center gap-1.5 font-bold text-red-800">
                <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
                คำเตือนสำคัญ: พบประวัติแพ้ยา / อาการไม่พึงประสงค์ (ADR) จำนวน{" "}
                {safetySignals.length} รายการ
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 ps-5 text-red-900">
                {safetySignals.map((sig) => (
                  <li key={sig.id}>
                    <strong>{sig.title}</strong>
                    {sig.detail ? ` — ${sig.detail}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-lg border border-emerald-600/40 bg-emerald-50/50 px-3.5 py-2 text-xs text-emerald-900">
              <strong>ประวัติแพ้ยา / ADR:</strong>{" "}
              ไม่พบประวัติการแพ้ยาที่บันทึกในระบบ HOSxP
              (กรุณาสอบถามผู้ป่วยและญาติซ้ำทุกครั้งก่อนให้ยา)
            </div>
          )}
        </section>

        {/* Section 3: Latest Clinical Summary & Next Appointment */}
        <section className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-300 p-3 text-xs">
            <h2 className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-900">
              <Stethoscope className="size-3.5" aria-hidden="true" />
              2. การมารับบริการล่าสุด &amp; การวินิจฉัย
            </h2>
            {latestVisit ? (
              <div className="space-y-1">
                <p>
                  <span className="text-slate-500">วันที่รับบริการ: </span>
                  <strong>
                    {formatBuddhistDate(latestVisit.date)}
                  </strong> (VN{" "}
                  <span className="tabular-nums">{latestVisit.vn}</span>)
                </p>
                {latestScreening?.chiefComplaint && (
                  <p>
                    <span className="text-slate-500">อาการสำคัญ (CC): </span>
                    <span>{latestScreening.chiefComplaint}</span>
                  </p>
                )}
                {latestScreening && (
                  <p className="tabular-nums">
                    <span className="text-slate-500">สัญญาณชีพ: </span>
                    BP{" "}
                    <strong>
                      {latestScreening.systolicBloodPressure ?? "-"}/
                      {latestScreening.diastolicBloodPressure ?? "-"}
                    </strong>{" "}
                    · PR <strong>{latestScreening.pulse ?? "-"}</strong> · RR{" "}
                    <strong>{latestScreening.respiratoryRate ?? "-"}</strong> ·
                    T <strong>{latestScreening.temperature ?? "-"}°C</strong> ·
                    BW <strong>{latestScreening.weight ?? "-"} kg</strong>
                  </p>
                )}
                {latestDiagnoses.length > 0 && (
                  <div className="pt-1">
                    <span className="text-slate-500">วินิจฉัย (ICD-10): </span>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {latestDiagnoses.slice(0, 6).map((dx) => (
                        <span
                          key={dx.id}
                          className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[0.7rem] font-semibold"
                        >
                          {dx.code}
                          {dx.name ? ` ${dx.name}` : ""}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-slate-500">ไม่พบประวัติการรับบริการล่าสุด</p>
            )}
          </div>

          <div className="rounded-lg border border-slate-300 p-3 text-xs">
            <h2 className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-900">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              3. นัดหมายครั้งถัดไป &amp; เป้าหมายส่งต่อ
            </h2>
            {data.upcomingAppointment ? (
              <div className="mb-2 rounded border border-slate-200 bg-slate-50 p-2">
                <p>
                  <span className="text-slate-500">วันนัดครั้งถัดไป: </span>
                  <strong className="text-slate-950">
                    {formatBuddhistDate(data.upcomingAppointment.nextDate)}
                    {data.upcomingAppointment.nextTime
                      ? ` เวลา ${data.upcomingAppointment.nextTime.slice(0, 5)} น.`
                      : ""}
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">คลินิก: </span>
                  <strong>{data.upcomingAppointment.clinicName || "-"}</strong>
                  {data.upcomingAppointment.doctorName
                    ? ` · ${data.upcomingAppointment.doctorName}`
                    : ""}
                </p>
                {data.upcomingAppointment.appCause && (
                  <p>
                    <span className="text-slate-500">สาเหตุนัด: </span>
                    {data.upcomingAppointment.appCause}
                  </p>
                )}
              </div>
            ) : (
              <p className="mb-2 text-slate-500">
                ยังไม่มีวันนัดหมายล่วงหน้าในระบบ HOSxP (oapp)
              </p>
            )}
            <p>
              <span className="font-semibold text-slate-700">
                วัตถุประสงค์ส่งต่อ:{" "}
              </span>
              {referralReason}
            </p>
            {referralNote.trim() && (
              <p className="mt-1 rounded border border-slate-300 bg-amber-50/70 px-2 py-1 font-medium text-slate-900">
                หมายเหตุผู้ส่งต่อ: {referralNote}
              </p>
            )}
          </div>
        </section>

        {/* Section 4: Latest Medications */}
        <section className="mt-4 space-y-1.5">
          <h2 className="flex items-center gap-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wide text-slate-800">
            <Pill className="size-3.5" aria-hidden="true" />
            4. รายการยาล่าสุดที่ได้รับ ({latestMedications.length} รายการ
            {latestVisit
              ? ` · วันที่ ${formatBuddhistDate(latestVisit.date)}`
              : ""}
            )
          </h2>
          {latestMedications.length === 0 ? (
            <p className="text-xs text-slate-500">
              ไม่มีรายการยาในครั้งที่มารับบริการล่าสุด
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
              {latestMedications.slice(0, 14).map((med, idx) => (
                <div
                  key={med.id}
                  className="flex items-start justify-between gap-2 rounded border border-slate-200 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {idx + 1}. {med.title}
                    </p>
                    {med.detail && (
                      <p className="text-[0.7rem] text-slate-600">
                        {med.detail}
                      </p>
                    )}
                  </div>
                  {med.quantity !== null && (
                    <span className="shrink-0 font-semibold text-slate-700 tabular-nums">
                      ×{med.quantity}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 5: Key Labs */}
        {labItems.items.length > 0 && (
          <section className="mt-4 space-y-1.5">
            <h2 className="flex items-center gap-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wide text-slate-800">
              <TestTube2 className="size-3.5" aria-hidden="true" />
              5. ผลตรวจทางห้องปฏิบัติการล่าสุด
              {labItems.visitDate
                ? ` (${formatBuddhistDate(labItems.visitDate)})`
                : ""}
            </h2>
            <div className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-4">
              {labItems.items.map((lab) => (
                <div
                  key={lab.id}
                  className={
                    lab.critical || lab.abnormal
                      ? "rounded border border-red-300 bg-red-50/50 px-2 py-1"
                      : "rounded border border-slate-200 px-2 py-1"
                  }
                >
                  <p className="truncate text-[0.6875rem] text-slate-600">
                    {lab.name}
                  </p>
                  <p className="font-bold text-slate-950 tabular-nums">
                    {lab.result ?? "-"} {lab.unit ?? ""}
                    {lab.critical
                      ? " (วิกฤต)"
                      : lab.abnormal
                        ? " (ผิดปกติ)"
                        : ""}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 6: Recent Home Visits */}
        <section className="mt-4 space-y-1.5">
          <h2 className="flex items-center gap-1.5 border-b border-slate-200 pb-1 text-xs font-bold uppercase tracking-wide text-slate-800">
            <House className="size-3.5" aria-hidden="true" />
            6. ประวัติการเยี่ยมบ้านล่าสุด ({data.recentHomeVisits.length}{" "}
            ครั้งล่าสุด)
          </h2>
          {data.recentHomeVisits.length === 0 ? (
            <p className="text-xs text-slate-500">
              ยังไม่พบประวัติการเยี่ยมบ้านในระบบ HOSxP
              (เป็นการส่งต่อเยี่ยมบ้านครั้งแรก)
            </p>
          ) : (
            <div className="space-y-1.5">
              {data.recentHomeVisits.map((visit) => (
                <div
                  key={visit.vn}
                  className="rounded border border-slate-200 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-slate-900">
                      วันที่ {formatBuddhistDate(visit.visitDate)}
                      {visit.staffName
                        ? ` · ผู้เยี่ยม: ${visit.staffName}`
                        : ""}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[0.6875rem] font-semibold">
                      {visit.pps && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">
                          PPS: {visit.pps}
                        </span>
                      )}
                      {visit.painScore && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">
                          Pain: {visit.painScore}/10
                        </span>
                      )}
                      {visit.bedType && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">
                          เตียง {visit.bedType}
                        </span>
                      )}
                      {visit.barthelIndex && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5">
                          BI: {visit.barthelIndex}
                        </span>
                      )}
                    </div>
                  </div>
                  {(visit.chiefComplaint || visit.history) && (
                    <p className="mt-1 line-clamp-2 text-[0.72rem] text-slate-700">
                      {visit.chiefComplaint
                        ? `CC: ${visit.chiefComplaint} · `
                        : ""}
                      {visit.history}
                    </p>
                  )}
                  {visit.activities.length > 0 && (
                    <p className="mt-0.5 text-[0.6875rem] text-slate-600">
                      กิจกรรม: {visit.activities.join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section 7: Feedback Box & Signatures for รพ.สต. */}
        <section className="mt-5 space-y-3 border-t border-slate-300 pt-3 text-xs">
          <div>
            <p className="font-bold text-slate-800">
              บันทึกผลการติดตามเยี่ยมบ้าน (สำหรับเจ้าหน้าที่ รพ.สต. / อสม.
              บันทึกและตอบกลับ):
            </p>
            <div className="mt-2 space-y-3.5">
              <div className="border-b border-dotted border-slate-400 pb-3" />
              <div className="border-b border-dotted border-slate-400 pb-3" />
              <div className="border-b border-dotted border-slate-400 pb-3" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 pt-4 text-center">
            <div className="space-y-1">
              <p>
                ลงชื่อ .......................................................
                ผู้ส่งต่อข้อมูล
              </p>
              <p className="font-semibold">({staffName})</p>
              <p className="text-[0.7rem] text-slate-600">
                โรงพยาบาลอรัญประเทศ · วันที่{" "}
                {formatBuddhistDate(data.printedDate)}
              </p>
            </div>
            <div className="space-y-1">
              <p>
                ลงชื่อ .......................................................
                ผู้รับเยี่ยมบ้าน
              </p>
              <p className="font-semibold">
                (.......................................................)
              </p>
              <p className="text-[0.7rem] text-slate-600">
                {data.healthCenter || "หน่วยบริการปฐมภูมิ (รพ.สต.)"} · วันที่
                ......../......../........
              </p>
            </div>
          </div>
        </section>
      </article>
    </section>
  );
}
