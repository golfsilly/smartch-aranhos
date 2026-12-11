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
import type { AuditDailyTrendPoint } from "../types";

const numberFormat = new Intl.NumberFormat("th-TH");

export function AdminAuditTrendChart({
  data,
}: {
  data: AuditDailyTrendPoint[];
}) {
  const hasActivity = data.some((d) => d.total > 0);

  return (
    <div className="rounded-2xl border border-primary/12 bg-card p-4 shadow-xs sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-foreground sm:text-base">
            แนวโน้มการเข้าถึงข้อมูลผู้ป่วย (14 วันล่าสุด)
          </h3>
          <p className="text-xs text-muted-foreground">
            แยกตามกลุ่มการเปิดดูเวชระเบียน EMR, ประวัติเยี่ยมบ้าน และการส่งออก/พิมพ์เอกสาร (ครั้ง/วัน)
          </p>
        </div>
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[0.7rem] font-semibold text-primary">
          หน่วย: ครั้ง
        </span>
      </div>

      {!hasActivity ? (
        <div className="grid h-64 place-items-center rounded-xl border border-dashed border-primary/15 bg-muted/20 text-center">
          <div className="space-y-1 px-4">
            <p className="text-sm font-semibold text-foreground">
              ยังไม่มีบันทึกการเข้าถึงในช่วง 14 วันล่าสุด
            </p>
            <p className="text-xs text-muted-foreground">
              เมื่อบุคลากรเปิดดูเวชระเบียน EMR, ประวัติเยี่ยมบ้าน หรือส่งออกไฟล์ กราฟจะแสดงอัตโนมัติ
            </p>
          </div>
        </div>
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: -10, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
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
                cursor={{ fill: "var(--muted)", opacity: 0.45 }}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: "0.75rem",
                  fontSize: "12px",
                  color: "var(--popover-foreground)",
                }}
                formatter={(value, name) => [
                  `${numberFormat.format(Number(value ?? 0))} ครั้ง`,
                  String(name ?? ""),
                ]}
              />
              <Legend
                wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              />
              <Bar
                dataKey="emrViews"
                name="เวชระเบียน EMR"
                stackId="a"
                fill="var(--chart-1)"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="homeVisits"
                name="ประวัติเยี่ยมบ้าน"
                stackId="a"
                fill="var(--chart-4)"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="exportsAndPrints"
                name="ส่งออก / พิมพ์ใบส่งต่อ"
                stackId="a"
                fill="var(--chart-3)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
