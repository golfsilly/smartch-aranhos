"use client";

import { formatBuddhistDate } from "@/lib/dates";
import { BarChart3, TrendingUp } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { KpiMonthlyPoint, KpiRpstRow } from "../types";

const numberFormat = new Intl.NumberFormat("th-TH");

function MonthlyTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: KpiMonthlyPoint }[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-primary/15 bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg shadow-primary/10">
      <p className="font-semibold text-foreground">{item.label}</p>
      <div className="mt-1.5 space-y-0.5 text-muted-foreground">
        <p>
          ผู้ป่วยกลุ่มเป้าหมาย:{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {numberFormat.format(item.targetPatients)} ราย
          </span>
        </p>
        <p>
          ได้รับการเยี่ยมบ้าน:{" "}
          <span className="font-semibold text-healthcare tabular-nums">
            {numberFormat.format(item.visitedPatients)} ราย (
            {item.coverageRate.toFixed(1)}%)
          </span>
        </p>
        <p>
          จำนวนครั้งเยี่ยมบ้านรวม:{" "}
          <span className="font-semibold text-primary tabular-nums">
            {numberFormat.format(item.homeVisits)} ครั้ง
          </span>
        </p>
      </div>
    </div>
  );
}

export function KpiMonthlyTrendChart({
  data,
  startDate,
  endDate,
}: {
  data: KpiMonthlyPoint[];
  startDate: string;
  endDate: string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 bg-linear-to-r from-muted/55 to-card px-4 py-3.5 sm:px-5">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <TrendingUp aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-foreground sm:text-base">
              แนวโน้มผู้ป่วยกลุ่มเป้าหมายเทียบกับการเยี่ยมบ้านรายเดือน
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              ช่วงวันที่ {formatBuddhistDate(startDate)} –{" "}
              {formatBuddhistDate(endDate)} · หน่วย: ราย
            </p>
          </div>
        </div>
      </header>

      {data.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          ไม่พบข้อมูลรายเดือนในช่วงวันที่ที่เลือก
        </div>
      ) : (
        <div className="overflow-x-auto px-3 py-4 sm:px-5">
          <div className="h-76 min-w-[30rem] w-full sm:h-84">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 18, right: 16, left: 4, bottom: 12 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "จำนวนผู้ป่วย (ราย)",
                    angle: -90,
                    position: "insideLeft",
                    offset: 10,
                    style: {
                      fill: "var(--muted-foreground)",
                      fontSize: 12,
                      textAnchor: "middle",
                    },
                  }}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", fillOpacity: 0.45 }}
                  content={<MonthlyTooltip />}
                />
                <Legend
                  wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
                />
                <Bar
                  dataKey="targetPatients"
                  name="ผู้ป่วยกลุ่มเป้าหมาย (ราย)"
                  fill="var(--chart-2)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
                <Bar
                  dataKey="visitedPatients"
                  name="ได้รับการเยี่ยมบ้าน (ราย)"
                  fill="var(--chart-3)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={36}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}

function RpstCoverageTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: KpiRpstRow }[];
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="rounded-xl border border-primary/15 bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg shadow-primary/10">
      <p className="font-semibold text-foreground">{item.name}</p>
      <div className="mt-1.5 space-y-0.5 text-muted-foreground">
        <p>
          ความครอบคลุม:{" "}
          <span className="font-bold text-primary tabular-nums">
            {item.coverageRate.toFixed(1)}%
          </span>
        </p>
        <p>
          เยี่ยมแล้ว / เป้าหมาย:{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {numberFormat.format(item.visitedPatients)} /{" "}
            {numberFormat.format(item.targetPatients)} ราย
          </span>
        </p>
        <p>
          จำนวนครั้งเยี่ยมบ้าน:{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {numberFormat.format(item.homeVisits)} ครั้ง
          </span>
        </p>
      </div>
    </div>
  );
}

export function KpiRpstCoverageChart({
  data,
  targetPercent = 70,
}: {
  data: KpiRpstRow[];
  targetPercent?: number;
}) {
  const minChartWidth = Math.max(520, data.length * 76);

  return (
    <section className="overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-xs">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/10 bg-linear-to-r from-muted/55 to-card px-4 py-3.5 sm:px-5">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-healthcare/12 text-healthcare">
            <BarChart3 aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-foreground sm:text-base">
              อัตราความครอบคลุมการเยี่ยมบ้านแยกตาม รพ.สต.
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              หน่วย: ร้อยละ (%) · เส้นอ้างอิงเป้าหมาย {targetPercent}%
            </p>
          </div>
        </div>
      </header>

      {data.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          ไม่พบข้อมูล รพ.สต. ในช่วงวันที่ที่เลือก
        </div>
      ) : (
        <div className="overflow-x-auto px-3 py-4 sm:px-5">
          <div
            style={{
              minWidth: data.length > 8 ? `${minChartWidth}px` : undefined,
            }}
            className="h-80 w-full sm:h-92"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 24, right: 16, left: 4, bottom: 72 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                />
                <XAxis
                  dataKey="name"
                  interval={0}
                  angle={-32}
                  textAnchor="end"
                  height={76}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  label={{
                    value: "ความครอบคลุม (%)",
                    angle: -90,
                    position: "insideLeft",
                    offset: 10,
                    style: {
                      fill: "var(--muted-foreground)",
                      fontSize: 12,
                      textAnchor: "middle",
                    },
                  }}
                />
                <Tooltip
                  cursor={{ fill: "var(--muted)", fillOpacity: 0.45 }}
                  content={<RpstCoverageTooltip />}
                />
                <ReferenceLine
                  y={targetPercent}
                  stroke="var(--primary)"
                  strokeDasharray="4 4"
                  label={{
                    value: `เป้า ${targetPercent}%`,
                    position: "insideTopRight",
                    fill: "var(--primary)",
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                />
                <Bar
                  dataKey="coverageRate"
                  name="ความครอบคลุม (%)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={48}
                >
                  {data.map((row) => (
                    <Cell
                      key={row.id || row.name}
                      fill={
                        row.coverageRate >= targetPercent
                          ? "var(--chart-3)"
                          : "var(--chart-1)"
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="coverageRate"
                    position="top"
                    formatter={(value) =>
                      typeof value === "number" ? `${value.toFixed(1)}%` : ""
                    }
                    style={{
                      fill: "var(--foreground)",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}
