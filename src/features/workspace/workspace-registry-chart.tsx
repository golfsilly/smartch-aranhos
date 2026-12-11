"use client";

import { formatBuddhistDate } from "@/lib/dates";
import { BarChart3 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RegistryCountItem } from "./workspace-overview-queries";

const numberFormat = new Intl.NumberFormat("th-TH");

type TooltipPayloadItem = {
  payload?: RegistryCountItem;
};

function OverviewChartTooltip({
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
      <div className="flex items-center gap-2">
        <span className="font-semibold text-foreground">{item.label}</span>
        <span className="rounded border border-primary/20 bg-primary/10 px-1.5 py-0.5 text-[0.625rem] font-semibold text-primary">
          {item.code}
        </span>
      </div>
      <p className="mt-1 text-muted-foreground">
        จำนวนผู้ป่วยเดือนนี้:{" "}
        <span className="font-bold text-primary tabular-nums">
          {numberFormat.format(item.count)} ราย
        </span>
      </p>
      <p className="mt-0.5 text-[0.6875rem] text-muted-foreground">
        คลิกแท่งกราฟเพื่อเปิดทะเบียน
      </p>
    </div>
  );
}

export function WorkspaceRegistryChart({
  data,
  startDate,
  endDate,
}: {
  data: RegistryCountItem[];
  startDate: string;
  endDate: string;
}) {
  const router = useRouter();

  return (
    <section
      aria-labelledby="workspace-registry-chart-title"
      className="overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/55 to-card px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <BarChart3 aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <h2
              id="workspace-registry-chart-title"
              className="text-sm font-semibold text-foreground sm:text-base"
            >
              จำนวนผู้ป่วยแยกตามทะเบียน (เดือนนี้)
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              ช่วงวันที่ {formatBuddhistDate(startDate)} –{" "}
              {formatBuddhistDate(endDate)} · หน่วย: ราย (คลิกที่แท่งกราฟเพื่อเปิดทะเบียน)
            </p>
          </div>
        </div>
      </header>

      <div className="overflow-x-auto px-3 py-4 sm:px-5">
        <div className="h-72 min-w-[30rem] w-full sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 24, right: 16, left: 4, bottom: 12 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="var(--border)"
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="shortLabel"
                interval={0}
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
                content={<OverviewChartTooltip />}
              />
              <Bar
                dataKey="count"
                name="จำนวนผู้ป่วย (ราย)"
                radius={[8, 8, 0, 0]}
                maxBarSize={56}
                className="cursor-pointer"
                onClick={(entry) => {
                  const payload = entry?.payload as
                    | RegistryCountItem
                    | undefined;
                  if (payload?.href) {
                    router.push(payload.href);
                  }
                }}
              >
                {data.map((item) => (
                  <Cell key={item.id} fill={item.fillToken} />
                ))}
                <LabelList
                  dataKey="count"
                  position="top"
                  formatter={(value) =>
                    typeof value === "number"
                      ? numberFormat.format(value)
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
