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
import type {
  EclaimGapCoverageSummary,
  EclaimGapHealthCenterSummary,
} from "../types";

const countFormat = new Intl.NumberFormat("th-TH");
const bahtFormat = new Intl.NumberFormat("th-TH", {
  maximumFractionDigits: 0,
});

export function EclaimGapCharts({
  byHealthCenter,
  byCoverage,
}: {
  byHealthCenter: EclaimGapHealthCenterSummary[];
  byCoverage: EclaimGapCoverageSummary[];
}) {
  const topHealthCenters = byHealthCenter.slice(0, 12);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="rounded-2xl border border-primary/12 bg-card p-4 shadow-xs sm:p-5 lg:col-span-2">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-foreground sm:text-base">
              เปรียบเทียบเคสได้รับเงิน vs เคสตกหล่น แยกตามหน่วยบริการ (รพ.สต.)
            </h3>
            <p className="text-xs text-muted-foreground">
              เรียงลำดับจากหน่วยบริการที่พบเคสยังไม่มียอดตอบกลับมากที่สุด (หน่วย: ราย)
            </p>
          </div>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-[0.7rem] font-semibold text-primary">
            Top {topHealthCenters.length} หน่วยบริการ
          </span>
        </div>

        {topHealthCenters.length === 0 ? (
          <div className="grid h-72 place-items-center rounded-xl border border-dashed border-primary/15 bg-muted/20 text-xs text-muted-foreground">
            ไม่พบข้อมูลผู้ป่วย Z515 ในช่วงวันที่ที่เลือก
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topHealthCenters}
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
                  dataKey="reimbursed"
                  name="ได้รับเงินแล้ว (REP)"
                  stackId="claim"
                  fill="var(--chart-3)"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="gap"
                  name="ยังไม่พบยอดเบิก (ตกหล่น)"
                  stackId="claim"
                  fill="var(--destructive)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-primary/12 bg-card p-4 shadow-xs sm:p-5">
        <div className="mb-3">
          <h3 className="text-sm font-bold text-foreground sm:text-base">
            สรุปอัตราเบิกชดเชยตามสิทธิการรักษา
          </h3>
          <p className="text-xs text-muted-foreground">
            แยกตามกลุ่มสิทธิหลัก เพื่อโฟกัสเคสสิทธิบัตรทอง (UCS) ที่ส่งเบิกได้
          </p>
        </div>

        {byCoverage.length === 0 ? (
          <p className="py-12 text-center text-xs text-muted-foreground">
            ยังไม่มีข้อมูลสิทธิการรักษา
          </p>
        ) : (
          <div className="space-y-3">
            {byCoverage.map((item) => (
              <div
                key={item.coverageGroup}
                className="space-y-1.5 rounded-xl border border-primary/10 bg-muted/25 p-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate text-xs font-bold text-foreground">
                    {item.coverageGroup}
                  </p>
                  <span className="shrink-0 text-xs font-bold text-primary tabular-nums">
                    {item.reimbursementRate.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-healthcare transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(0, item.reimbursementRate))}%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[0.7rem] text-muted-foreground tabular-nums">
                  <span>
                    ได้เงิน {countFormat.format(item.reimbursed)} /{" "}
                    {countFormat.format(item.total)} ราย
                  </span>
                  <span className="font-semibold text-destructive">
                    ตกหล่น {countFormat.format(item.gap)} ราย
                  </span>
                </div>
                {item.reimbursedAmount > 0 && (
                  <p className="text-[0.6875rem] font-medium text-healthcare tabular-nums">
                    ยอดรับแล้ว ฿{bahtFormat.format(item.reimbursedAmount)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
