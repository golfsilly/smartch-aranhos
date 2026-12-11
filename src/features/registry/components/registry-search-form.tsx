"use client";

import { RpstBarChart } from "@/components/rpst-bar-chart";
import { Button } from "@/components/ui/button";
import { PalliativeDateRange } from "@/features/palliative/components/palliative-date-range";
import {
  SearchResultsSkeleton,
  SearchStart,
} from "@/features/palliative/components/search-feedback";
import type { getSearchMonths } from "@/features/palliative/lib/search-dates";
import {
  ChevronDown,
  CircleAlert,
  ListFilter,
  RotateCcw,
  Search,
} from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import type {
  RegistryHealthCenterOption,
  RegistryHomeVisitRequest,
  RegistryHomeVisitState,
  RegistrySearchResponse,
  RegistrySearchResult,
} from "../queries";
import {
  RegistrySearchPagination,
  RegistrySearchResults,
} from "./registry-search-results";

const inputClass =
  "h-13 w-full min-w-0 rounded-xl border border-primary/15 bg-card px-3 text-base outline-none transition-colors hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 sm:text-sm";

type SearchViewState = {
  result?: RegistrySearchResult;
  failure?: { message: string; submission: FormData };
};

export function RegistrySearchForm({
  months,
  healthCenters,
  onSearch,
  onLoadVisits,
  chartTitle,
  chartEmptyMessage,
  pdxBadgeClassName,
  lockedStatus,
}: {
  months: ReturnType<typeof getSearchMonths>;
  healthCenters: RegistryHealthCenterOption[];
  onSearch: (form: FormData) => Promise<RegistrySearchResponse>;
  onLoadVisits: (request: RegistryHomeVisitRequest) => Promise<RegistryHomeVisitState>;
  chartTitle: string;
  chartEmptyMessage: string;
  pdxBadgeClassName?: string;
  lockedStatus?: "alive" | "deceased";
}) {
  const [dates, setDates] = useState(months.current);
  const [term, setTerm] = useState("");
  const [healthCenterId, setHealthCenterId] = useState("all");
  const [status, setStatus] = useState(lockedStatus ?? "all");
  const [selectedRpst, setSelectedRpst] = useState<string | null>(null);

  const [{ result, failure }, searchAction, pending] = useActionState(
    async (
      previous: SearchViewState,
      submission: FormData,
    ): Promise<SearchViewState> => {
      try {
        const response = await onSearch(submission);
        if (response.status === "success") {
          setSelectedRpst(null);
          return { result: response };
        }
        return {
          result: previous.result,
          failure: { message: response.message, submission },
        };
      } catch {
        return {
          result: previous.result,
          failure: {
            message: "การค้นหาขัดข้อง กรุณาลองอีกครั้ง",
            submission,
          },
        };
      }
    },
    {},
  );

  function resetFilters() {
    setDates(months.current);
    setTerm("");
    setHealthCenterId("all");
    setStatus(lockedStatus ?? "all");
  }

  return (
    <div className="space-y-5">
      <form
        action={searchAction}
        aria-labelledby="registry-filters-title"
        className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-[0_10px_32px_-24px] shadow-primary/40"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3 sm:px-5">
          <h2
            id="registry-filters-title"
            className="flex items-center gap-2.5 text-sm font-semibold sm:text-base"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
              <ListFilter aria-hidden="true" className="size-4" />
            </span>
            ตัวกรองการค้นหา
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetFilters}
            className="text-muted-foreground"
          >
            <RotateCcw aria-hidden="true" /> คืนค่าตัวกรอง
          </Button>
        </div>

        <div
          className={
            lockedStatus
              ? "grid items-end gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(16.5rem,1.5fr)_minmax(0,1.15fr)_auto]"
              : "grid items-end gap-4 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(0,1fr)_minmax(16.5rem,1.5fr)_minmax(0,1.05fr)_minmax(0,0.9fr)_auto]"
          }
        >
          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            HN หรือชื่อผู้ป่วย
            <span className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                className={`${inputClass} ps-9`}
                name="term"
                autoComplete="off"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
                maxLength={100}
              />
            </span>
          </label>

          <PalliativeDateRange
            dates={dates}
            today={months.today}
            onChange={setDates}
          />

          <label className="grid min-w-0 gap-1.5 text-sm font-medium">
            หน่วยบริการ (รพ.สต.)
            <span className="relative">
              <select
                className={`${inputClass} appearance-none pe-9`}
                name="healthCenterId"
                value={healthCenterId}
                onChange={(event) => setHealthCenterId(event.target.value)}
              >
                <option value="all">ทั้งหมด</option>
                {healthCenters.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
                <option value="none">นอกเขตบริการ</option>
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </span>
          </label>

          {lockedStatus ? (
            <input type="hidden" name="status" value={lockedStatus} />
          ) : (
            <label className="grid min-w-0 gap-1.5 text-sm font-medium">
              สถานะผู้ป่วย
              <span className="relative">
                <select
                  className={`${inputClass} appearance-none pe-9`}
                  name="status"
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="all">ทั้งหมด</option>
                  <option value="alive">ไม่พบข้อมูลเสียชีวิต</option>
                  <option value="deceased">เสียชีวิต</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </span>
            </label>
          )}

          <Button
            type="submit"
            size="lg"
            disabled={pending}
            className="h-13 gap-2 rounded-xl px-5 shadow-md shadow-primary/20 sm:col-span-2 xl:col-span-1"
          >
            <Search aria-hidden="true" />{" "}
            {pending ? "กำลังค้นหา…" : "ค้นหา"}
          </Button>
        </div>

        <div
          role="group"
          aria-label="ช่วงวันที่ด่วน"
          className="flex flex-wrap items-center gap-2 border-t border-primary/10 bg-muted/25 px-4 py-3 sm:px-5"
        >
          <span className="me-1 text-xs font-medium text-muted-foreground">
            ช่วงด่วน
          </span>
          {(
            [
              ["current", "เดือนนี้"],
              ["previous", "เดือนก่อน"],
            ] as const
          ).map(([key, label]) => {
            const range = months[key];
            const selected =
              dates.startDate === range.startDate &&
              dates.endDate === range.endDate;
            return (
              <Button
                key={key}
                type="button"
                variant="outline"
                size="sm"
                aria-pressed={selected}
                onClick={() => setDates(range)}
                className="rounded-full border-primary/10 bg-card px-3 aria-pressed:border-primary/25 aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                {label}
              </Button>
            );
          })}
        </div>
      </form>

      {failure && !pending && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
          <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />{" "}
            {failure.message}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              startTransition(() => searchAction(failure.submission))
            }
          >
            ลองอีกครั้ง
          </Button>
        </div>
      )}

      {pending && <SearchResultsSkeleton />}
      {!pending && result && (
        <>
          <RpstBarChart
            data={result.chartData}
            startDate={result.filters.startDate}
            endDate={result.filters.endDate}
            title={chartTitle}
            emptyMessage={chartEmptyMessage}
            selectedName={selectedRpst}
            onSelectName={setSelectedRpst}
          />
          <RegistrySearchResults
            result={result}
            loadVisits={onLoadVisits}
            pdxBadgeClassName={pdxBadgeClassName}
            hideStatusFilter={Boolean(lockedStatus)}
            selectedHealthCenter={selectedRpst}
            onClearHealthCenter={() => setSelectedRpst(null)}
          />
        </>
      )}
      {!pending && !result && !failure && <SearchStart />}
      {result && (result.page > 1 || result.hasNextPage) && (
        <RegistrySearchPagination
          result={result}
          action={searchAction}
          pending={pending}
        />
      )}
    </div>
  );
}
