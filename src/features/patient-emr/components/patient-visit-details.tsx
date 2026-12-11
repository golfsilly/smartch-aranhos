"use client";

import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Tabs } from "@base-ui/react/tabs";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  FileText,
  FlaskConical,
  Pill,
  ScanLine,
  Stethoscope,
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatBaht, formatThaiDate } from "../formatters";
import type {
  PatientEmrMedication,
  PatientEmrVisit,
  PatientVisitDetail,
  PatientVisitLab,
} from "../model";

function EmptyPanel({ label }: { label: string }) {
  return (
    <div className="grid min-h-44 place-items-center rounded-2xl border border-dashed border-primary/20 bg-muted/25 p-8 text-center">
      <div>
        <CheckCircle2
          className="mx-auto size-7 text-primary/60"
          aria-hidden="true"
        />
        <p className="mt-2.5 text-sm font-semibold text-foreground">
          ไม่พบ{label}ใน VN นี้
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          แสดงตามข้อมูลที่บันทึกไว้ใน HOSxP เท่านั้น
        </p>
      </div>
    </div>
  );
}

function VitalTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-primary/10 bg-muted/40 px-3 py-2.5 text-center">
      <dt className="text-[0.7rem] font-medium text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 wrap-break-word text-sm font-bold text-primary tabular-nums">
        {value}
      </dd>
    </div>
  );
}

function ScreeningPanel({ detail }: { detail: PatientVisitDetail }) {
  const screening = detail.screening;
  if (!screening) return <EmptyPanel label="ข้อมูลคัดกรอง" />;

  const bloodPressure =
    screening.systolicBloodPressure !== null ||
    screening.diastolicBloodPressure !== null
      ? `${screening.systolicBloodPressure ?? "–"}/${screening.diastolicBloodPressure ?? "–"} mmHg`
      : "–";

  const infoItems = [
    { label: "แผนก / จุดบริการ", value: screening.specialty || "ไม่ระบุ" },
    { label: "แพทย์ผู้ตรวจ", value: screening.examiningDoctor || "ไม่ระบุ" },
    { label: "ผู้ซักประวัติ", value: screening.historyTaker || "ไม่ระบุ" },
  ];

  const vitals = [
    {
      label: "BMI",
      value: screening.bmi === null ? "–" : screening.bmi.toFixed(2),
    },
    {
      label: "น้ำหนัก",
      value: screening.weight === null ? "–" : `${screening.weight} kg`,
    },
    {
      label: "ส่วนสูง",
      value: screening.height === null ? "–" : `${screening.height} cm`,
    },
    { label: "ความดันโลหิต", value: bloodPressure },
    {
      label: "ชีพจร (PR)",
      value: screening.pulse === null ? "–" : `${screening.pulse} /min`,
    },
    {
      label: "อุณหภูมิ",
      value:
        screening.temperature === null ? "–" : `${screening.temperature} °C`,
    },
    {
      label: "หายใจ (RR)",
      value:
        screening.respiratoryRate === null
          ? "–"
          : `${screening.respiratoryRate} /min`,
    },
  ];

  return (
    <div className="space-y-5">
      <dl className="grid gap-3 sm:grid-cols-3">
        {infoItems.map(({ label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-primary/10 bg-background/60 px-3.5 py-2.5"
          >
            <dt className="text-xs font-medium text-muted-foreground">
              {label}
            </dt>
            <dd className="mt-0.5 wrap-break-word text-sm font-semibold text-foreground">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <dl
        aria-label="สัญญาณชีพและสัดส่วนร่างกาย"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7"
      >
        {vitals.map((item) => (
          <VitalTile key={item.label} label={item.label} value={item.value} />
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-primary/10 bg-background/60 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-primary">
            <FileText className="size-3.5" aria-hidden="true" />
            อาการสำคัญ (Chief Complaint)
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {screening.chiefComplaint || "ไม่ระบุ"}
          </p>
        </div>
        <div className="rounded-xl border border-primary/10 bg-background/60 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold text-primary">
            <Stethoscope className="size-3.5" aria-hidden="true" />
            การตรวจร่างกาย (Physical Examination)
          </p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {screening.physicalExam || "ไม่ระบุ"}
          </p>
        </div>
      </div>
    </div>
  );
}

function drugProfileFields(medication: PatientEmrMedication) {
  const profile = medication.drugProfile;
  if (!profile) {
    return [{ label: "สถานะข้อมูล", value: "ไม่พบข้อมูลเพิ่มเติมใน drugitems" }];
  }
  return [
    ["ชื่อยา", profile.name],
    ["ชื่อสามัญ", profile.genericName],
    ["ความแรง", profile.strength],
    ["รูปแบบยา", profile.dosageform],
    ["หน่วยนับ", profile.units],
    ["จำนวนต่อบรรจุภัณฑ์", profile.packQuantity],
    ["Therapeutic", profile.therapeutic],
    ["DID", profile.did],
    ["TTMT code", profile.ttmtCode],
    ["Drug note", profile.drugnote],
    ["SKS drug code", profile.sksDrugCode],
    ["TPU code list", profile.tpuCodeList],
    ["สถานะ HOSxP", profile.istatus],
  ].map(([label, value]) => ({ label, value }));
}

function drugProfilePrices(medication: PatientEmrMedication) {
  const profile = medication.drugProfile;
  return [
    { label: "ราคา 1", opd: profile?.unitprice ?? null, ipd: profile?.ipdPrice ?? null },
    { label: "ราคา 2", opd: profile?.price2 ?? null, ipd: profile?.ipdPrice2 ?? null },
    { label: "ราคา 3", opd: profile?.price3 ?? null, ipd: profile?.ipdPrice3 ?? null },
  ];
}

function MedicationPanel({ visit }: { visit: PatientEmrVisit }) {
  const [selectedMedication, setSelectedMedication] =
    useState<PatientEmrMedication | null>(null);

  if (!visit.medications.length) return <EmptyPanel label="รายการยา" />;

  return (
    <div>
      <p className="mb-3 text-xs text-muted-foreground">
        คลิกที่รายการยาเพื่อดูข้อมูลจากตาราง drugitems และราคา OPD / IPD
      </p>
      <div className="space-y-2">
        {visit.medications.map((medication) => {
          const stopped = medication.type === "stopped-medication";
          return (
            <button
              type="button"
              key={medication.id}
              onClick={() => setSelectedMedication(medication)}
              className="flex w-full flex-col gap-2 rounded-xl border border-primary/12 bg-background/60 p-3.5 text-start transition-colors hover:border-primary/30 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-lg",
                    stopped
                      ? "bg-destructive/10 text-destructive"
                      : "bg-primary/10 text-primary",
                  )}
                >
                  <Pill className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="wrap-break-word text-sm font-semibold text-foreground">
                      {medication.title}
                    </span>
                    {stopped && (
                      <span className="inline-flex rounded-md bg-destructive/10 px-2 py-0.5 text-[0.6875rem] font-semibold text-destructive">
                        หยุดยา / ยกเลิก
                      </span>
                    )}
                  </div>
                  {medication.icode && (
                    <span className="mt-0.5 block text-xs text-muted-foreground tabular-nums">
                      icode {medication.icode}
                    </span>
                  )}
                </div>
              </div>

              <span className="shrink-0 rounded-lg bg-muted/65 px-2.5 py-1 text-xs font-semibold text-foreground tabular-nums">
                {medication.quantity === null
                  ? medication.detail
                  : `จำนวน ${medication.quantity.toLocaleString("th-TH")}${
                      medication.drugProfile?.units
                        ? ` ${medication.drugProfile.units}`
                        : ""
                    }`}
              </span>
            </button>
          );
        })}
      </div>

      <Dialog
        open={selectedMedication !== null}
        onOpenChange={(open) => !open && setSelectedMedication(null)}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border border-primary/15 p-0 sm:max-w-2xl">
          {selectedMedication && (
            <>
              <DialogHeader className="border-b border-primary/10 bg-linear-to-r from-muted/70 to-card px-5 py-4 pe-12">
                <span className="inline-flex w-fit rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary tabular-nums">
                  Drugitems · icode {selectedMedication.icode ?? "ไม่ระบุ"}
                </span>
                <DialogTitle className="mt-1.5 text-lg font-bold sm:text-xl">
                  {selectedMedication.title}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-4 p-5">
                <section className="rounded-xl border border-primary/10 bg-muted/30 p-3.5">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-foreground">
                      ราคาจำหน่าย
                    </h4>
                    <span className="text-xs text-muted-foreground">
                      บาท / หน่วย
                    </span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {drugProfilePrices(selectedMedication).map((price) => (
                      <div
                        key={price.label}
                        className="rounded-lg border border-primary/10 bg-card px-3 py-2"
                      >
                        <p className="text-xs font-semibold text-primary">
                          {price.label}
                        </p>
                        <div className="mt-1.5 grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <p className="text-[0.65rem] text-muted-foreground">
                              OPD
                            </p>
                            <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                              {formatBaht(price.opd)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[0.65rem] text-muted-foreground">
                              IPD
                            </p>
                            <p className="mt-0.5 font-semibold text-foreground tabular-nums">
                              {formatBaht(price.ipd)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <dl className="grid gap-x-6 sm:grid-cols-2">
                  {drugProfileFields(selectedMedication).map((field) => (
                    <div
                      key={field.label}
                      className="flex min-w-0 items-baseline justify-between gap-3 border-b border-primary/10 py-2.5"
                    >
                      <dt className="shrink-0 text-xs text-muted-foreground">
                        {field.label}
                      </dt>
                      <dd className="min-w-0 wrap-break-word text-end text-sm font-medium text-foreground">
                        {field.value || "ไม่ระบุ"}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

type LabTableRow = PatientVisitLab & { statusKey: string };

function LabPanel({ detail }: { detail: PatientVisitDetail }) {
  const rows = useMemo<LabTableRow[]>(
    () =>
      detail.labs.map((lab) => ({
        ...lab,
        statusKey: lab.critical
          ? "critical"
          : lab.abnormal
            ? "abnormal"
            : lab.confirmed
              ? "confirmed"
              : "resulted",
      })),
    [detail.labs],
  );

  const columns = useMemo<DataTableColumnDef<LabTableRow>[]>(
    () => [
      {
        accessorKey: "name",
        meta: { label: "รายการตรวจ" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รายการตรวจ" />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.original.name}
          </span>
        ),
      },
      {
        id: "result",
        accessorFn: (row) => `${row.result ?? ""} ${row.unit ?? ""}`.trim(),
        meta: { label: "ผลตรวจ" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผลตรวจ" />
        ),
        cell: ({ row }) => {
          const lab = row.original;
          return (
            <span
              className={cn(
                "font-semibold tabular-nums",
                lab.critical
                  ? "text-destructive"
                  : lab.abnormal
                    ? "text-amber-700"
                    : "text-foreground",
              )}
            >
              {lab.result ?? "–"} {lab.unit ?? ""}
            </span>
          );
        },
      },
      {
        accessorKey: "normalValue",
        meta: { label: "ค่าอ้างอิงปกติ" },
        header: "ค่าอ้างอิงปกติ",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.normalValue ?? "–"}
          </span>
        ),
      },
      {
        accessorKey: "statusKey",
        filterFn: "equalsString",
        meta: { label: "สถานะ", align: "center" },
        header: ({ column }) => (
          <SortableHeader column={column} label="สถานะ" align="center" />
        ),
        cell: ({ row }) => {
          const lab = row.original;
          return (
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                lab.critical
                  ? "bg-destructive/12 text-destructive"
                  : lab.abnormal
                    ? "bg-amber-500/15 text-amber-800"
                    : lab.confirmed
                      ? "bg-healthcare/12 text-healthcare"
                      : "bg-muted text-muted-foreground",
              )}
            >
              {lab.critical
                ? "Critical"
                : lab.abnormal
                  ? "Abnormal"
                  : lab.confirmed
                    ? "ยืนยันแล้ว"
                    : "มีผลแล้ว"}
            </span>
          );
        },
      },
    ],
    [],
  );

  const facetFilters = useMemo<DataTableFacetFilter[]>(
    () => [
      {
        columnId: "statusKey",
        label: "สถานะ",
        options: [
          { label: "Critical", value: "critical" },
          { label: "Abnormal", value: "abnormal" },
          { label: "ยืนยันแล้ว", value: "confirmed" },
          { label: "มีผลแล้ว", value: "resulted" },
        ],
      },
    ],
    [],
  );

  if (!detail.labs.length) return <EmptyPanel label="ผลตรวจ LAB" />;

  return (
    <DataTable
      columns={columns}
      data={rows}
      defaultPageSize={10}
      minTableWidthClass="min-w-[34rem]"
      searchPlaceholder="ค้นหารายการตรวจ LAB…"
      facetFilters={facetFilters}
    />
  );
}

function XrayPanel({ detail }: { detail: PatientVisitDetail }) {
  if (!detail.xrays.length) return <EmptyPanel label="ผลตรวจ X-ray" />;

  return (
    <div className="space-y-3">
      {detail.xrays.map((xray) => (
        <article
          key={xray.id}
          className="rounded-xl border border-primary/12 bg-background/60 p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent">
                <ScanLine className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-foreground sm:text-base">
                  {xray.name}
                </h4>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-3.5" aria-hidden="true" />
                    วันที่ตรวจ {formatThaiDate(xray.orderDate)}
                  </span>
                  {xray.requestDoctorName && (
                    <span className="inline-flex items-center gap-1">
                      <Stethoscope
                        className="size-3.5 text-primary"
                        aria-hidden="true"
                      />
                      แพทย์ผู้สั่งตรวจ:{" "}
                      <strong className="font-medium text-foreground">
                        {xray.requestDoctorName}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted/65 px-2.5 py-1 text-muted-foreground tabular-nums">
                    <Clock3 className="size-3 text-primary" aria-hidden="true" />
                    สั่งตรวจ:{" "}
                    <strong className="text-foreground">
                      {xray.orderTime ? `${xray.orderTime} น.` : "ไม่ระบุ"}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted/65 px-2.5 py-1 text-muted-foreground tabular-nums">
                    ตรวจจริง:{" "}
                    <strong className="text-foreground">
                      {xray.examinedTime ? `${xray.examinedTime} น.` : "ไม่ระบุ"}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted/65 px-2.5 py-1 text-muted-foreground tabular-nums">
                    รายงานผล:{" "}
                    <strong className="text-foreground">
                      {xray.reportTime ? `${xray.reportTime} น.` : "ไม่ระบุ"}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <span
              className={cn(
                "inline-flex w-fit shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold",
                xray.confirmed
                  ? "bg-healthcare/12 text-healthcare"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {xray.confirmed ? "ยืนยันผลแล้ว" : "รอผล"}
            </span>
          </div>

          <div className="mt-3.5 rounded-xl border border-primary/10 bg-card p-3.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <FileText className="size-3.5 text-primary" aria-hidden="true" />
              รายงานผลรังสีวิทยา
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {xray.report || "ยังไม่มีรายงานผล"}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}

function DiagnosisPanel({ detail }: { detail: PatientVisitDetail }) {
  if (!detail.diagnoses.length) return <EmptyPanel label="รายการวินิจฉัย" />;

  return (
    <div className="space-y-2">
      {detail.diagnoses.map((diagnosis, index) => (
        <article
          key={diagnosis.id}
          className="flex items-start gap-3 rounded-xl border border-primary/12 bg-background/60 p-3.5"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-bold text-primary tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="text-sm leading-snug font-medium text-foreground">
              <span className="inline-flex rounded-md border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary tabular-nums">
                {diagnosis.code}
              </span>
              {diagnosis.name && (
                <span className="ms-2">{diagnosis.name}</span>
              )}
            </p>
            {diagnosis.type && (
              <p className="mt-1 text-xs text-muted-foreground">
                ประเภทวินิจฉัย (DiagType): {diagnosis.type}
              </p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}

const tabClass =
  "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 border-b-2 border-transparent px-3.5 py-2.5 text-xs font-semibold text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-active:border-primary data-active:text-primary sm:px-4 sm:text-sm";

export function PatientVisitDetails({
  visit,
  detail,
}: {
  visit: PatientEmrVisit;
  detail: PatientVisitDetail;
}) {
  return (
    <section
      aria-label={`รายละเอียด VN ${visit.vn}`}
      className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm"
    >
      <header className="border-b border-primary/10 bg-linear-to-r from-muted/65 via-muted/25 to-card px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Activity className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold tracking-tight text-foreground tabular-nums sm:text-xl">
                VN {visit.vn}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays
                    className="size-3.5 text-primary"
                    aria-hidden="true"
                  />
                  {formatThaiDate(detail.screening?.visitDate ?? visit.date)}
                  {detail.screening?.visitTime
                    ? ` ${detail.screening.visitTime} น.`
                    : ""}
                </span>
                {detail.screening?.serviceShift && (
                  <span className="inline-flex items-center gap-1">
                    <Clock3
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    เวร:{" "}
                    <strong className="font-medium text-foreground">
                      {detail.screening.serviceShift}
                    </strong>
                  </span>
                )}
                {detail.screening?.coverage && (
                  <span>
                    สิทธิ:{" "}
                    <strong className="font-medium text-foreground">
                      {detail.screening.coverage}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="hidden flex-wrap gap-1.5 text-xs sm:flex">
            <span className="rounded-md bg-muted/75 px-2 py-1 font-medium text-muted-foreground tabular-nums">
              ยา {visit.medications.length}
            </span>
            <span className="rounded-md bg-muted/75 px-2 py-1 font-medium text-muted-foreground tabular-nums">
              LAB {detail.labs.length}
            </span>
            <span className="rounded-md bg-muted/75 px-2 py-1 font-medium text-muted-foreground tabular-nums">
              X-ray {detail.xrays.length}
            </span>
            <span className="rounded-md bg-muted/75 px-2 py-1 font-medium text-muted-foreground tabular-nums">
              วินิจฉัย {detail.diagnoses.length}
            </span>
          </div>
        </div>
      </header>

      <Tabs.Root defaultValue="screening">
        <div className="overflow-x-auto border-b border-primary/10 bg-muted/20 px-2 sm:px-4">
          <Tabs.List className="flex min-w-max items-center gap-1">
            <Tabs.Tab value="screening" className={tabClass}>
              <ClipboardCheck className="size-4" aria-hidden="true" />
              คัดกรอง
            </Tabs.Tab>
            <Tabs.Tab value="medications" className={tabClass}>
              <Pill className="size-4" aria-hidden="true" />
              รายการยา
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums">
                {visit.medications.length}
              </span>
            </Tabs.Tab>
            <Tabs.Tab value="labs" className={tabClass}>
              <FlaskConical className="size-4" aria-hidden="true" />
              ผล LAB
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums">
                {detail.labs.length}
              </span>
            </Tabs.Tab>
            <Tabs.Tab value="xray" className={tabClass}>
              <ScanLine className="size-4" aria-hidden="true" />
              X-ray
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums">
                {detail.xrays.length}
              </span>
            </Tabs.Tab>
            <Tabs.Tab value="diagnosis" className={tabClass}>
              <Stethoscope className="size-4" aria-hidden="true" />
              วินิจฉัย
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums">
                {detail.diagnoses.length}
              </span>
            </Tabs.Tab>
          </Tabs.List>
        </div>

        <Tabs.Panel value="screening" className="p-4 outline-none sm:p-6">
          <ScreeningPanel detail={detail} />
        </Tabs.Panel>
        <Tabs.Panel value="medications" className="p-4 outline-none sm:p-6">
          <MedicationPanel visit={visit} />
        </Tabs.Panel>
        <Tabs.Panel value="labs" className="p-4 outline-none sm:p-6">
          <LabPanel detail={detail} />
        </Tabs.Panel>
        <Tabs.Panel value="xray" className="p-4 outline-none sm:p-6">
          <XrayPanel detail={detail} />
        </Tabs.Panel>
        <Tabs.Panel value="diagnosis" className="p-4 outline-none sm:p-6">
          <DiagnosisPanel detail={detail} />
        </Tabs.Panel>
      </Tabs.Root>
    </section>
  );
}
