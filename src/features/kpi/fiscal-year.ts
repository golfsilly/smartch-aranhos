import { getBangkokDate } from "@/lib/dates";
import type { SearchDates } from "@/features/palliative/lib/search-dates";

export type KpiPreset = {
  id: string;
  label: string;
  dates: SearchDates;
};

export type KpiPeriodPresets = {
  today: string;
  currentFiscalYearBe: number;
  defaultDates: SearchDates;
  presets: KpiPreset[];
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

export function formatThaiMonthKey(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month || month < 1 || month > 12) return monthKey;
  const beShort = String((year + 543) % 100).padStart(2, "0");
  return `${thaiMonthShort[month - 1]} ${beShort}`;
}

function clampEndDate(candidate: string, today: string): string {
  return candidate > today ? today : candidate;
}

export function getKpiPeriodPresets(now = new Date()): KpiPeriodPresets {
  const today = getBangkokDate(now);
  const [year, month] = today.split("-").map(Number);

  // Thai fiscal year runs Oct 1 (FY_AD - 1) through Sep 30 (FY_AD).
  const currentFyAd = month >= 10 ? year + 1 : year;
  const currentFyBe = currentFyAd + 543;
  const fyStartYear = currentFyAd - 1;

  const fyStart = `${fyStartYear}-10-01`;
  const currentFyDates: SearchDates = {
    startDate: fyStart,
    endDate: today,
  };

  const prevFyDates: SearchDates = {
    startDate: `${fyStartYear - 1}-10-01`,
    endDate: `${fyStartYear}-09-30`,
  };

  const currentMonthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const currentMonthDates: SearchDates = {
    startDate: currentMonthStart,
    endDate: today,
  };

  const quarters: KpiPreset[] = [
    {
      id: "q1",
      label: "ไตรมาส 1 (ต.ค.–ธ.ค.)",
      dates: {
        startDate: `${fyStartYear}-10-01`,
        endDate: clampEndDate(`${fyStartYear}-12-31`, today),
      },
    },
    {
      id: "q2",
      label: "ไตรมาส 2 (ม.ค.–มี.ค.)",
      dates: {
        startDate: `${currentFyAd}-01-01`,
        endDate: clampEndDate(`${currentFyAd}-03-31`, today),
      },
    },
    {
      id: "q3",
      label: "ไตรมาส 3 (เม.ย.–มิ.ย.)",
      dates: {
        startDate: `${currentFyAd}-04-01`,
        endDate: clampEndDate(`${currentFyAd}-06-30`, today),
      },
    },
    {
      id: "q4",
      label: "ไตรมาส 4 (ก.ค.–ก.ย.)",
      dates: {
        startDate: `${currentFyAd}-07-01`,
        endDate: clampEndDate(`${currentFyAd}-09-30`, today),
      },
    },
  ].filter((q) => q.dates.startDate <= today);

  return {
    today,
    currentFiscalYearBe: currentFyBe,
    defaultDates: currentFyDates,
    presets: [
      {
        id: "fy-current",
        label: `ปีงบฯ ${currentFyBe}`,
        dates: currentFyDates,
      },
      {
        id: "fy-previous",
        label: `ปีงบฯ ${currentFyBe - 1}`,
        dates: prevFyDates,
      },
      {
        id: "month-current",
        label: "เดือนนี้",
        dates: currentMonthDates,
      },
      ...quarters,
    ],
  };
}
