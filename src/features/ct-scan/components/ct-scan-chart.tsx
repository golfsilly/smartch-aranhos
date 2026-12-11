"use client";

import { formatBuddhistDate } from "@/lib/dates";
import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CtScanPttypeSummary } from "../types";

const numberFormat = new Intl.NumberFormat("th-TH");

type TooltipPayloadItem = {
  payload?: CtScanPttypeSummary;
};

function CtTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly TooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-primary/15 bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg shadow-primary/10">
      <p className="font-semibold text-foreground">{item.group}</p>
      <div className="mt-1.5 space-y-0.5 text-muted-foreground">
        <p>
          มูลค่ารวม:{" "}
          <span className="font-bold text-primary tabular-nums">
            {numberFormat.format(item.amount)} บาท
          </span>
        </p>
        <p>
          จำนวนรายการ:{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {numberFormat.format(item.items)} รายการ
          </span>
        </p>
        <p>
          จำนวนผู้ป่วย:{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {numberFormat.format(item.patients)} ราย
          </span>
        </p>
      </div>
    </div>
  );
}

export function CtScanChart({
  data,
  startDate,
  endDate,
}: {
  data: CtScanPttypeSummary[];
  startDate: string;
  endDate: string;
}) {
  if (data.length === 0) return null;

  return (
    <section
      aria-labelledby="ct-scan-chart-title"
      className="overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 bg-linear-to-r from-muted/55 to-card px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent/12 text-accent">
            <BarChart3 aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <h2
              id="ct-scan-chart-title"
              className="text-sm font-semibold text-foreground sm:text-base"
            >
              สรุปมูลค่า CT Scan แยกตามสิทธิการรักษา
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              ช่วงวันที่ {formatBuddhistDate(startDate)} –{" "}
              {formatBuddhistDate(endDate)} · หน่วย: บาท
            </p>
          </div>
        </div>
      </header>

      <div className="px-3 py-4 sm:px-5">
        <div className="h-68 w-full sm:h-76">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 24, right: 16, left: 12, bottom: 12 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="group"
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(value) =>
                  typeof value === "number" ? numberFormat.format(value) : String(value)
                }
                tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={76}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)", fillOpacity: 0.45 }}
                content={<CtTooltip />}
              />
              <Bar
                dataKey="amount"
                name="มูลค่ารวม (บาท)"
                fill="var(--chart-4)"
                radius={[8, 8, 0, 0]}
                maxBarSize={64}
              >
                <LabelList
                  dataKey="amount"
                  position="top"
                  formatter={(value) =>
                    typeof value === "number"
                      ? `${numberFormat.format(value)} ฿`
                      : String(value ?? "")
                  }
                  style={{
                    fill: "var(--foreground)",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
