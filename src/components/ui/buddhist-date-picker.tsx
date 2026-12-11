"use client";

import { Button } from "@/components/ui/button";
import { formatBuddhistDate } from "@/lib/dates";
import { Popover } from "@base-ui/react/popover";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import type { ClassNames } from "react-day-picker";
import { DayPicker } from "react-day-picker/buddhist";

const buddhistYearOffset = 543;
const monthFormat = new Intl.DateTimeFormat("th-TH", { month: "long", timeZone: "UTC" });
const thaiMonths = Array.from({ length: 12 }, (_, month) =>
  monthFormat.format(new Date(Date.UTC(2000, month, 1))),
);

const calendarClasses = {
  month_caption: "sr-only",
  month_grid: "w-full table-fixed border-separate border-spacing-y-1 text-center",
  weekday: "h-8 text-xs font-medium text-muted-foreground",
  day: "p-0.5",
  day_button: "mx-auto grid aspect-square w-full max-w-9 place-items-center rounded-lg text-sm font-medium tabular-nums outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45 disabled:hover:bg-transparent aria-disabled:opacity-45",
  selected: "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button:hover]:bg-primary",
  today: "[&>button]:underline [&>button]:underline-offset-4",
} satisfies Partial<ClassNames>;

function toDate(value: string) {
  return new Date(`${value}T00:00:00Z`);
}

function monthStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

type DatePickerProps = {
  label: string;
  name: string;
  value: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  today: string;
  onChange: (value: string) => void;
};

export function BuddhistDatePicker({ label, name, value, min, max, disabled, today, onChange }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => monthStart(toDate(value || today)));
  const popup = useRef<HTMLDivElement>(null);
  const minDate = min ? toDate(min) : undefined;
  const maxDate = max ? toDate(max) : undefined;
  const firstMonth = minDate ? monthStart(minDate) : new Date(Date.UTC(1000, 0, 1));
  const lastMonth = maxDate ? monthStart(maxDate) : new Date(Date.UTC(9999, 11, 1));
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const shownYear = year + buddhistYearOffset;

  function showMonth(nextYear: number, nextMonth: number) {
    const target = new Date(Date.UTC(nextYear, nextMonth, 1));
    setMonth(new Date(Math.min(lastMonth.getTime(), Math.max(firstMonth.getTime(), target.getTime()))));
  }

  return (
    <Popover.Root open={open} onOpenChange={(nextOpen) => {
      if (nextOpen) setMonth(monthStart(toDate(value || today)));
      setOpen(nextOpen);
    }}>
      <input type="hidden" name={name} value={value} />
      <Popover.Trigger
        aria-label={`${label} ${value ? formatBuddhistDate(value) : "เลือกวันที่"}`}
        disabled={disabled}
        className="group flex h-13 w-full min-w-0 items-center gap-2 px-2.5 text-start outline-none transition-colors hover:bg-muted/60 focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-60 data-popup-open:bg-muted/70 sm:px-3"
      >
        <CalendarDays aria-hidden="true" className="hidden size-4 shrink-0 text-primary min-[430px]:block" />
        <span className="min-w-0 flex-1">
          <span className="block text-[0.6875rem] leading-tight font-medium text-muted-foreground">{label}</span>
          <span className="mt-0.5 block text-sm leading-tight font-semibold whitespace-nowrap tabular-nums">{value ? formatBuddhistDate(value) : "เลือกวันที่"}</span>
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground group-data-popup-open:rotate-180" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner align="start" sideOffset={8} collisionPadding={12} className="z-50">
          <Popover.Popup
            ref={popup}
            initialFocus={() => popup.current?.querySelector<HTMLButtonElement>("[role=grid] button[tabindex='0']") ?? true}
            className="w-82 max-w-[calc(100vw-1.5rem)] max-h-(--available-height) overflow-y-auto rounded-2xl border border-primary/15 bg-popover text-popover-foreground shadow-xl shadow-primary/15 outline-none motion-safe:transition-[opacity,transform] motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0"
          >
            <div className="border-b border-primary/10 bg-linear-to-br from-muted/80 to-popover px-4 py-3">
              <Popover.Title className="flex items-center gap-2 text-sm font-semibold">
                <CalendarDays aria-hidden="true" className="size-4 text-primary" /> {label}
              </Popover.Title>
            </div>
            <div className="p-3">
              <div className="mb-1 flex items-center gap-1.5">
                <Button type="button" variant="ghost" size="icon-sm" aria-label="เดือนก่อนหน้า" disabled={month <= firstMonth} onClick={() => showMonth(year, monthIndex - 1)}>
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <select
                  aria-label="เดือน"
                  value={monthIndex}
                  onChange={(event) => showMonth(year, Number(event.target.value))}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-primary/15 bg-background/60 px-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {thaiMonths.map((name, index) => {
                    const option = new Date(Date.UTC(year, index, 1));
                    return <option key={name} value={index} disabled={option < firstMonth || option > lastMonth}>{name}</option>;
                  })}
                </select>
                <label className="flex h-9 shrink-0 items-center gap-1 rounded-lg border border-primary/15 bg-background/60 px-2 text-xs text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
                  พ.ศ.
                  <input
                    key={shownYear}
                    aria-label="ปี พ.ศ."
                    inputMode="numeric"
                    maxLength={5}
                    defaultValue={shownYear}
                    className="w-10 bg-transparent text-center text-sm font-semibold text-foreground tabular-nums outline-none"
                    onBlur={(event) => {
                      const input = event.currentTarget;
                      const digits = input.value.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50));
                      const requestedYear = Number(digits) - buddhistYearOffset;
                      if (/^\d{4,5}$/.test(digits) && requestedYear >= 1000 && requestedYear <= 9999) {
                        showMonth(requestedYear, monthIndex);
                      }
                      input.value = String(shownYear);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.currentTarget.blur();
                    }}
                  />
                </label>
                <Button type="button" variant="ghost" size="icon-sm" aria-label="เดือนถัดไป" disabled={month >= lastMonth} onClick={() => showMonth(year, monthIndex + 1)}>
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
              <DayPicker
                mode="single"
                required
                hideNavigation
                month={month}
                onMonthChange={(date) => setMonth(monthStart(date))}
                today={toDate(today)}
                selected={value ? toDate(value) : undefined}
                disabled={[...(minDate ? [{ before: minDate }] : []), ...(maxDate ? [{ after: maxDate }] : [])]}
                startMonth={firstMonth}
                endMonth={lastMonth}
                timeZone="UTC"
                numerals="latn"
                classNames={calendarClasses}
                onSelect={(date) => {
                  if (!date) return;
                  onChange(date.toISOString().slice(0, 10));
                  setOpen(false);
                }}
              />
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
