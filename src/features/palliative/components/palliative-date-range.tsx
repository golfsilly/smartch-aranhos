"use client";

import { BuddhistDatePicker } from "@/components/ui/buddhist-date-picker";
import type { SearchDates } from "../lib/search-dates";

export function PalliativeDateRange({ dates, today, maxDate, onChange }: {
  dates: SearchDates;
  today: string;
  maxDate?: string;
  onChange: (dates: SearchDates) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-medium">ช่วงวันที่รับบริการ <span className="text-xs font-normal text-muted-foreground">(พ.ศ.)</span></legend>
      <div className="grid min-w-0 grid-cols-2 divide-x divide-primary/15 overflow-hidden rounded-xl border border-primary/15 bg-muted/30">
        <div className="min-w-0">
          <BuddhistDatePicker
            label="วันที่เริ่มต้น"
            name="startDate"
            value={dates.startDate}
            max={dates.endDate}
            today={today}
            onChange={(startDate) => onChange({ ...dates, startDate })}
          />
        </div>
        <div className="min-w-0">
          <BuddhistDatePicker
            label="วันที่สิ้นสุด"
            name="endDate"
            value={dates.endDate}
            min={dates.startDate}
            max={maxDate}
            today={today}
            onChange={(endDate) => onChange({ ...dates, endDate })}
          />
        </div>
      </div>
    </fieldset>
  );
}
