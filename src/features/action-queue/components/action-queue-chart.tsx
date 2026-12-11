"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ActionQueueHealthCenterBucket } from "../types";

const countFormat = new Intl.NumberFormat("th-TH");

export function ActionQueueHealthCenterChart({
  title,
  subtitle,
  buckets,
}: {
  title: string;
  subtitle: string;
  buckets: ActionQueueHealthCenterBucket[];
}) {
  const topBuckets = buckets.slice(0, 12);

  return (
    <div className="rounded-2xl border border-primary/12 bg-card p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-foreground sm:text-base">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[0.7rem] font-semibold text-primary">
          หน่วย: ราย (Top {topBuckets.length} รพ.สต.)
        </span>
      </div>

      {topBuckets.length === 0 ? (
        <div className="grid h-64 place-items-center rounded-xl border border-dashed border-primary/15 bg-muted/20 text-xs text-muted-foreground">
          ไม่พบเคสค้างติดตามตามเงื่อนไขที่เลือก
        </div>
      ) : (
        <div className="h-68 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={topBuckets}
              margin={{ top: 8, right: 12, left: -12, bottom: 28 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="name"
                interval={0}
                angle={-22}
                textAnchor="end"
                height={56}
                tick={{ fontSize: 10.5, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "0.75rem",
                  fontSize: "12px",
                  color: "var(--popover-foreground)",
                }}
                formatter={(value, name) => [
                  `${countFormat.format(Number(value ?? 0))} ราย`,
                  String(name ?? ""),
                ]}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "6px" }} />
              <Bar
                dataKey="critical"
                name="เร่งด่วนมาก"
                stackId="prio"
                fill="var(--destructive)"
              />
              <Bar
                dataKey="high"
                name="ควรติดตาม"
                stackId="prio"
                fill="var(--chart-2)"
              />
              <Bar
                dataKey="medium"
                name="ถึงกำหนด / เฝ้าระวัง"
                stackId="prio"
                fill="var(--chart-4)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
