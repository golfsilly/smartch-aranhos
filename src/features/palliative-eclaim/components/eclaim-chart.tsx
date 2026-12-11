"use client";

import { BarChart3, Banknote, CalendarDays } from "lucide-react";
import { useId } from "react";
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
import type { PalliativeEclaimMonthlySummary } from "../types";

const currencyFormat = new Intl.NumberFormat("th-TH", {
  maximumFractionDigits: 2,
});
const countFormat = new Intl.NumberFormat("th-TH");

type TooltipPayloadItem = {
  payload?: PalliativeEclaimMonthlySummary;
};

function EclaimTooltip({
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
      <p className="font-semibold text-foreground">
        งวด {item.periodLabel}{" "}
        <span className="font-normal text-muted-foreground tabular-nums">
          ({item.periodKey})
        </span>
      </p>
      <div className="mt-1.5 space-y-1 text-muted-foreground">
        <p className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 rounded-full bg-healthcare"
            />
            ยอดตอบกลับ
          </span>
          <span className="font-bold text-healthcare tabular-nums">
            ฿{currencyFormat.format(item.amount)}
          </span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>จำนวนรายการ</span>
          <span className="font-semibold text-foreground tabular-nums">
            {countFormat.format(item.records)} รายการ
          </span>
        </p>
        <p className="flex items-center justify-between gap-4">
          <span>ผู้ป่วย (HN ไม่ซ้ำ)</span>
          <span className="font-semibold text-foreground tabular-nums">
            {countFormat.format(item.patients)} ราย
          </span>
        </p>
      </div>
    </div>
  );
}

export function EclaimMonthlyChart({
  data,
}: {
  data: PalliativeEclaimMonthlySummary[];
}) {
  const titleId = useId();
  // Show up to the latest 24 monthly periods for crisp readability
  const chartData = data.length > 24 ? data.slice(-24) : data;
  const totalChartAmount = chartData.reduce((sum, item) => sum + item.amount, 0);
  const minChartWidth = Math.max(540, chartData.length * 74);

  return (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-xs"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/55 to-card px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-healthcare/12 text-healthcare">
            <BarChart3 aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-sm font-semibold text-foreground sm:text-base"
            >
              กราฟยอดเงินชดเชย E-Claim (Palliative Care) แยกรายงวดเดือน
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {data.length > 24
                ? `แสดง 24 งวดล่าสุด จากทั้งหมด ${countFormat.format(data.length)} งวด`
                : `ทั้งหมด ${countFormat.format(data.length)} งวดที่ได้รับเงินชดเชย`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-healthcare/10 px-2.5 py-1 font-semibold text-healthcare tabular-nums">
            <Banknote aria-hidden="true" className="size-3.5" />
            ฿{currencyFormat.format(totalChartAmount)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted/65 px-2.5 py-1 font-medium text-muted-foreground tabular-nums">
            <CalendarDays aria-hidden="true" className="size-3.5 text-primary" />
            {countFormat.format(chartData.length)} งวด
          </span>
        </div>
      </header>

      <div className="p-4 sm:p-5">
        {chartData.length === 0 ? (
          <p className="rounded-xl border border-dashed border-primary/15 bg-muted/25 py-10 text-center text-sm text-muted-foreground">
            ยังไม่มีข้อมูลยอดตอบกลับ E-Claim สำหรับแสดงกราฟ
          </p>
        ) : (
          <div className="overflow-x-auto pb-1">
            <div style={{ minWidth: `${minChartWidth}px`, height: "300px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 24, right: 16, left: 10, bottom: 28 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--color-border)"
                    strokeOpacity={0.7}
                  />
                  <XAxis
                    dataKey="periodLabel"
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    angle={-25}
                    textAnchor="end"
                    height={52}
                    interval={0}
                    tickLine={false}
                    axisLine={{ stroke: "var(--color-border)" }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    tickLine={false}
                    axisLine={false}
                    width={72}
                    tickFormatter={(v: number) =>
                      v >= 1000
                        ? `${countFormat.format(Math.round(v / 1000))}k`
                        : countFormat.format(v)
                    }
                    label={{
                      value: "บาท",
                      angle: -90,
                      position: "insideLeft",
                      offset: 0,
                      style: {
                        fontSize: 11,
                        fill: "var(--color-muted-foreground)",
                      },
                    }}
                  />
                  <Tooltip
                    content={<EclaimTooltip />}
                    cursor={{ fill: "var(--color-muted)", opacity: 0.45 }}
                  />
                  <Bar
                    dataKey="amount"
                    name="ยอดตอบกลับ (บาท)"
                    fill="var(--color-healthcare)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                  >
                    <LabelList
                      dataKey="amount"
                      position="top"
                      formatter={(value) => {
                        const num = Number(value);
                        if (!Number.isFinite(num) || num <= 0) return "";
                        return num >= 10000
                          ? `${(num / 1000).toFixed(1)}k`
                          : countFormat.format(Math.round(num));
                      }}
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        fill: "var(--color-foreground)",
                      }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
