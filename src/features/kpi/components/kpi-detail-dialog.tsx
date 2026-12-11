"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Phone,
  Printer,
  Target,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { loadKpiIndicatorPatients } from "../actions";
import type {
  KpiDashboardData,
  KpiIndicator,
  KpiIndicatorPatientRow,
} from "../types";

const numberFormat = new Intl.NumberFormat("th-TH");
const currencyFormat = new Intl.NumberFormat("th-TH", {
  maximumFractionDigits: 0,
});

export function KpiDetailDialog({
  indicator,
  data,
  onClose,
}: {
  indicator: KpiIndicator | null;
  data: KpiDashboardData;
  onClose: () => void;
}) {
  const [rows, setRows] = useState<KpiIndicatorPatientRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<"all" | "unmet" | "met">("unmet");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!indicator) return;
    let active = true;
    startTransition(async () => {
      setRows(null);
      setError(null);
      setFilterTab(indicator.id === "ct-scan-utilization" ? "all" : "unmet");
      const response = await loadKpiIndicatorPatients(
        indicator.id,
        data.filters,
      );
      if (!active) return;
      if (response.status === "error") {
        setError(response.message);
      } else {
        setRows(response.rows);
      }
    });
    return () => {
      active = false;
    };
  }, [indicator, data.filters]);

  const cohort = useMemo(() => {
    if (!indicator) return null;
    if (indicator.id.startsWith("coverage-")) {
      const regId = indicator.id.replace("coverage-", "");
      return data.cohorts.find((c) => c.id === regId) ?? null;
    }
    if (indicator.id === "palliative-new-case") {
      return data.cohorts.find((c) => c.id === "palliative") ?? null;
    }
    return null;
  }, [indicator, data.cohorts]);

  const filteredRows = useMemo(() => {
    if (!rows) return [];
    if (filterTab === "unmet") return rows.filter((r) => !r.met);
    if (filterTab === "met") return rows.filter((r) => r.met);
    return rows;
  }, [rows, filterTab]);

  if (!indicator) return null;

  const targetCount =
    indicator.targetPercent !== null && indicator.denominator > 0
      ? Math.ceil((indicator.targetPercent / 100) * indicator.denominator)
      : null;
  const gapPatients =
    targetCount !== null ? targetCount - indicator.numerator : null;
  const rateDiff =
    indicator.rate !== null && indicator.targetPercent !== null
      ? Math.round((indicator.rate - indicator.targetPercent) * 10) / 10
      : null;

  const unmetCount = rows ? rows.filter((r) => !r.met).length : 0;
  const metCount = rows ? rows.filter((r) => r.met).length : 0;

  return (
    <Dialog
      open={Boolean(indicator)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="flex max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl p-0 shadow-2xl sm:max-w-[min(72rem,calc(100%-3rem))]"
      >
        {/* Header */}
        <DialogHeader className="relative border-b border-primary/15 bg-linear-to-r from-primary/8 via-card to-card px-5 py-4 pe-14 text-start">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex rounded-lg border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">
              {indicator.code}
            </span>
            <span className="rounded-md bg-muted px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
              {indicator.category}
            </span>
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                indicator.status === "pass" && "bg-healthcare/12 text-healthcare",
                indicator.status === "below" && "bg-destructive/12 text-destructive",
                indicator.status === "monitor" && "bg-muted text-muted-foreground",
              )}
            >
              {indicator.status === "pass"
                ? "ผ่านเกณฑ์"
                : indicator.status === "below"
                  ? "ต่ำกว่าเกณฑ์"
                  : "เฝ้าระวัง"}
            </span>
          </div>
          <DialogTitle className="mt-1.5 text-base font-bold text-foreground sm:text-lg">
            {indicator.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {indicator.description} · ช่วงวันที่{" "}
            {formatBuddhistDate(data.filters.startDate)} –{" "}
            {formatBuddhistDate(data.filters.endDate)}
          </DialogDescription>

          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon"
                className="absolute end-3 top-3 size-9 rounded-full"
              />
            }
            aria-label="ปิดหน้าต่าง"
          >
            <X aria-hidden="true" className="size-4" />
          </DialogClose>
        </DialogHeader>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {/* 4 Summary Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-primary/12 bg-muted/25 p-3.5">
              <p className="text-[0.7rem] font-medium text-muted-foreground">
                ตัวตั้ง ({indicator.numeratorLabel})
              </p>
              <p className="mt-1 text-xl font-bold text-foreground tabular-nums">
                {numberFormat.format(indicator.numerator)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {indicator.unit}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-primary/12 bg-muted/25 p-3.5">
              <p className="text-[0.7rem] font-medium text-muted-foreground">
                ตัวหาร ({indicator.denominatorLabel})
              </p>
              <p className="mt-1 text-xl font-bold text-foreground tabular-nums">
                {numberFormat.format(indicator.denominator)}{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  {indicator.unit}
                </span>
              </p>
            </div>

            <div className="rounded-xl border border-primary/12 bg-muted/25 p-3.5">
              <p className="text-[0.7rem] font-medium text-muted-foreground">
                ผลงานจริง / เกณฑ์เป้าหมาย
              </p>
              <p className="mt-1 text-xl font-bold text-primary tabular-nums">
                {indicator.rate !== null ? `${indicator.rate.toFixed(1)}%` : "–"}
                {indicator.targetPercent !== null && (
                  <span className="ms-1.5 text-xs font-medium text-muted-foreground">
                    (เป้า ≥ {indicator.targetPercent}%)
                  </span>
                )}
              </p>
            </div>

            <div
              className={cn(
                "rounded-xl border p-3.5",
                gapPatients !== null && gapPatients > 0
                  ? "border-destructive/25 bg-destructive/6"
                  : "border-healthcare/25 bg-healthcare/8",
              )}
            >
              <p className="text-[0.7rem] font-medium text-muted-foreground">
                วิเคราะห์ส่วนต่างเป้าหมาย
              </p>
              {gapPatients === null ? (
                <p className="mt-1 text-sm font-semibold text-foreground">
                  ตัวชี้วัดเฝ้าระวัง
                </p>
              ) : gapPatients > 0 ? (
                <p className="mt-1 text-sm font-bold text-destructive tabular-nums">
                  ขาดอีก {numberFormat.format(gapPatients)} {indicator.unit}
                  {rateDiff !== null && ` (${rateDiff.toFixed(1)}%)`}
                </p>
              ) : (
                <p className="mt-1 text-sm font-bold text-healthcare tabular-nums">
                  เกินเป้าแล้ว +{numberFormat.format(Math.abs(gapPatients))}{" "}
                  {indicator.unit}
                  {rateDiff !== null && ` (+${rateDiff.toFixed(1)}%)`}
                </p>
              )}
            </div>
          </div>

          {/* Cohort / CT Breakdown */}
          {cohort && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/12 bg-card px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <UsersRound className="size-4 text-primary" aria-hidden="true" />
                โครงสร้างผู้ป่วย:
              </span>
              <span className="rounded-md bg-primary/10 px-2 py-0.5 font-semibold text-primary tabular-nums">
                รายใหม่ {numberFormat.format(cohort.newPatients)} ราย
              </span>
              <span className="rounded-md bg-muted px-2 py-0.5 font-semibold text-foreground tabular-nums">
                รายเก่า {numberFormat.format(cohort.returningPatients)} ราย
              </span>
              <span className="rounded-md bg-healthcare/12 px-2 py-0.5 font-semibold text-healthcare tabular-nums">
                เยี่ยมแล้ว {numberFormat.format(cohort.visitedPatients)} ราย
              </span>
              <span className="rounded-md bg-destructive/10 px-2 py-0.5 font-semibold text-destructive tabular-nums">
                ยังไม่เยี่ยม{" "}
                {numberFormat.format(
                  Math.max(0, cohort.totalPatients - cohort.visitedPatients),
                )}{" "}
                ราย
              </span>
            </div>
          )}

          {indicator.id === "ct-scan-utilization" && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {data.ctSummary.byPttype.map((item) => (
                <div
                  key={item.group}
                  className="rounded-xl border border-primary/10 bg-muted/20 p-3 text-xs"
                >
                  <p className="font-bold text-foreground">{item.group}</p>
                  <p className="mt-0.5 text-muted-foreground tabular-nums">
                    {numberFormat.format(item.patients)} ราย ·{" "}
                    {numberFormat.format(item.items)} ครั้ง
                  </p>
                  <p className="font-semibold text-primary tabular-nums">
                    ฿{currencyFormat.format(item.amount)}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Live Patient Drill-Down */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <Target className="size-4 text-primary" aria-hidden="true" />
                รายชื่อผู้ป่วยในตัวชี้วัดนี้ (สูงสุด 200 ราย)
              </h3>
              <div className="inline-flex rounded-xl border border-primary/15 bg-muted/40 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setFilterTab("unmet")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-semibold transition-colors",
                    filterTab === "unmet"
                      ? "bg-card text-destructive shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  ยังไม่ผ่าน ({numberFormat.format(unmetCount)})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("met")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-semibold transition-colors",
                    filterTab === "met"
                      ? "bg-card text-healthcare shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  ผ่านแล้ว ({numberFormat.format(metCount)})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab("all")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 font-semibold transition-colors",
                    filterTab === "all"
                      ? "bg-card text-primary shadow-2xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  ทั้งหมด ({numberFormat.format(rows?.length ?? 0)})
                </button>
              </div>
            </div>

            {pending || (!rows && !error) ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <LoaderCircle className="size-3.5 motion-safe:animate-spin" />
                  กำลังดึงรายชื่อผู้ป่วยจาก HOSxP...
                </div>
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 rounded-xl" />
                ))}
              </div>
            ) : error ? (
              <p className="flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive/8 p-3 text-xs text-destructive">
                <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            ) : filteredRows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-primary/15 bg-muted/20 py-8 text-center text-xs text-muted-foreground">
                ไม่พบรายชื่อผู้ป่วยในกลุ่มที่เลือก
              </div>
            ) : (
              <div className="max-h-[26rem] space-y-1.5 overflow-y-auto pe-1">
                {filteredRows.map((row) => (
                  <div
                    key={row.hn}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/10 bg-card px-3.5 py-2.5 text-xs hover:border-primary/25"
                  >
                    <div className="min-w-44 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          href={`/patient-emr?q=${encodeURIComponent(row.hn)}`}
                          className="font-semibold text-foreground hover:text-primary hover:underline"
                        >
                          {row.fullName}
                        </Link>
                        <Link
                          href={`/patient-emr?q=${encodeURIComponent(row.hn)}`}
                          className="rounded border border-primary/20 bg-primary/8 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-primary tabular-nums"
                        >
                          HN {row.hn}
                        </Link>
                      </div>
                      <p className="text-[0.6875rem] text-muted-foreground">
                        {row.healthCenter} · รับบริการล่าสุด{" "}
                        {formatBuddhistDate(row.lastVisit)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {row.phone && (
                        <a
                          href={`tel:${row.phone.replace(/[^\d+]/g, "")}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-primary/15 bg-muted/40 px-2 py-1 text-[0.7rem] font-medium text-foreground hover:text-primary tabular-nums"
                        >
                          <Phone className="size-3 text-primary" aria-hidden="true" />
                          {row.phone}
                        </a>
                      )}
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                          row.met
                            ? "bg-healthcare/12 text-healthcare"
                            : "bg-destructive/10 text-destructive",
                        )}
                      >
                        {row.met && (
                          <CheckCircle2 className="size-3" aria-hidden="true" />
                        )}
                        {row.metLabel}
                      </span>
                      <Link
                        href={`/patient-emr/home-visit-sheet?hn=${encodeURIComponent(row.hn)}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/20 bg-primary/6 px-2 py-1 text-[0.7rem] font-semibold text-primary hover:bg-primary/15"
                        title="พิมพ์ใบส่งต่อเยี่ยมบ้าน"
                      >
                        <Printer className="size-3" aria-hidden="true" />
                        ใบส่งต่อ
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 bg-muted/25 px-5 py-3">
          <Button
            nativeButton={false}
            render={<Link href={indicator.href} />}
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 rounded-xl"
          >
            เปิดหน้าทะเบียนเต็ม
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onClose}
            className="h-9 rounded-xl px-4"
          >
            ปิดหน้าต่าง
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
