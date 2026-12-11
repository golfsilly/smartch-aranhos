"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import type { SearchDates } from "../lib/search-dates";
import { PalliativeDateRange } from "./palliative-date-range";

export function PalliativeReportFilters({ path, report, initialDates, today }: {
  path: string;
  report: string;
  initialDates: SearchDates;
  today: string;
}) {
  const [dates, setDates] = useState(initialDates);

  return (
    <form action={path} method="get" className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
      <input type="hidden" name="report" value={report} />
      <PalliativeDateRange dates={dates} today={today} maxDate={today} onChange={setDates} />
      <Button type="submit" size="lg" className="h-13 rounded-xl px-5">แสดงรายงาน</Button>
    </form>
  );
}
