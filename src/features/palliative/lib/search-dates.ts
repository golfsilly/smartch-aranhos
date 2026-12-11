import { getBangkokDate } from "@/lib/dates";

export type SearchDates = { startDate: string; endDate: string };

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function getSearchMonths(now = new Date()) {
  const today = getBangkokDate(now);
  const [year, month] = today.split("-").map(Number);

  function monthRange(monthOffset: number): SearchDates {
    return {
      startDate: new Date(Date.UTC(year, month + monthOffset - 1, 1)).toISOString().slice(0, 10),
      endDate: new Date(Date.UTC(year, month + monthOffset, 0)).toISOString().slice(0, 10),
    };
  }

  return {
    current: monthRange(0),
    previous: monthRange(-1),
    today,
  };
}
