export type PalliativeEclaimRow = {
  id: string;
  hn: string;
  patientName: string;
  phone: string | null;
  periodKey: string;
  periodLabel: string;
  monthPart: string;
  amount: number;
  rep: string;
  fileName: string;
};

export type PalliativeEclaimMonthlySummary = {
  periodKey: string;
  periodLabel: string;
  amount: number;
  records: number;
  patients: number;
};

export type PalliativeEclaimData = {
  rows: PalliativeEclaimRow[];
  monthlySummary: PalliativeEclaimMonthlySummary[];
  totalAmount: number;
  totalRecords: number;
  totalPatients: number;
  averageAmount: number;
  latestPeriodLabel: string | null;
};

const thaiMonthShort = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
] as const;

export function formatEclaimPeriodLabel(periodKey: string): string {
  const match = periodKey.match(/^(\d{4})-(\d{2})$/);
  if (!match) return periodKey || "–";
  const rawYear = Number(match[1]);
  const month = Number(match[2]);
  if (!rawYear || month < 1 || month > 12) return periodKey;
  const beYear = rawYear > 2400 ? rawYear : rawYear + 543;
  return `${thaiMonthShort[month - 1]} ${beYear}`;
}
