"use client";

import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  CalendarDays,
  ClipboardCheck,
  Pill,
} from "lucide-react";
import { formatThaiDate } from "../formatters";
import type { PatientEmrVisit } from "../model";

export function VisitNavigator({
  visits,
  selectedVn,
  onSelect,
}: {
  visits: PatientEmrVisit[];
  selectedVn: string | null;
  onSelect: (vn: string) => void;
}) {
  return (
    <aside className="min-w-0 overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm lg:sticky lg:top-20">
      <div className="flex items-start justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/60 to-card px-4 py-3.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-primary">
            <ClipboardCheck className="size-4 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-bold tracking-tight text-foreground sm:text-base">
              10 VN ล่าสุด
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            เลือกครั้งที่มารับบริการเพื่อดูรายละเอียด
          </p>
        </div>
        <span className="inline-flex shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary tabular-nums">
          {visits.length} ครั้ง
        </span>
      </div>

      <div
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto p-3 sm:grid sm:grid-cols-2 sm:overflow-visible lg:block lg:max-h-[calc(100svh-14rem)] lg:space-y-2 lg:overflow-y-auto"
        role="list"
        aria-label="รายการ VN ล่าสุด"
      >
        {visits.map((visit, index) => {
          const isSelected = selectedVn === visit.vn;
          const medicationCount = visit.medications.length;

          return (
            <div
              key={visit.id || `${visit.vn}-${index}`}
              role="listitem"
              className="w-[78vw] max-w-xs shrink-0 snap-start sm:w-auto sm:max-w-none"
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(visit.vn)}
                className={cn(
                  "group w-full rounded-xl border p-3 text-start transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none",
                  isSelected
                    ? "border-primary/35 bg-primary/8 shadow-xs"
                    : "border-primary/10 bg-background/60 hover:border-primary/25 hover:bg-muted/45",
                )}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        "grid size-8.5 shrink-0 place-items-center rounded-lg text-xs font-bold tabular-nums",
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-foreground tabular-nums">
                        VN {visit.vn}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        {formatThaiDate(visit.date)}
                      </span>
                    </span>
                  </div>
                  <ArrowUpRight
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 transition-transform motion-reduce:transition-none",
                      isSelected
                        ? "rotate-45 text-primary"
                        : "text-muted-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
                    )}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  {index === 0 && (
                    <span className="inline-flex rounded-md bg-primary/12 px-2 py-0.5 text-[0.6875rem] font-semibold text-primary">
                      ล่าสุด
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-muted-foreground tabular-nums">
                    <Pill className="size-3.5" aria-hidden="true" />
                    {medicationCount
                      ? `${medicationCount} รายการยา`
                      : "ไม่มีรายการยา"}
                  </span>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
