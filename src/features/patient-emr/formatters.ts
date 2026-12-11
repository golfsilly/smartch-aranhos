import type { PatientEmrPatient } from "./model";

const thaiDateFormatter = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const thaiLongDateFormatter = new Intl.DateTimeFormat("th-TH-u-ca-buddhist", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function parseDate(value: string | null) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(Date.UTC(year, month - 1, day));
}

export function formatThaiDate(value: string | null) {
  const date = parseDate(value);
  return date ? thaiDateFormatter.format(date) : "ไม่ระบุ";
}

export function formatThaiLongDate(value: string | null) {
  const date = parseDate(value);
  return date ? thaiLongDateFormatter.format(date) : "ไม่ระบุ";
}

export function formatPatientAge(patient: PatientEmrPatient) {
  if (!patient.age) return "ไม่ระบุ";
  return `${patient.age.years} ปี ${patient.age.months} เดือน ${patient.age.days} วัน`;
}

export function formatBaht(value: string | null) {
  if (!value) return "ไม่ระบุ";
  const amount = Number(value);
  return Number.isFinite(amount)
    ? `${amount.toLocaleString("th-TH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} บาท`
    : `${value} บาท`;
}
