"use client";

import { formatBuddhistDate } from "@/lib/dates";
import { BarChart3, Building2, UsersRound, X } from "lucide-react";
import { useId } from "react";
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

export type RpstCountDatum = {
  id: string;
  name: string;
  count: number;
};

const numberFormat = new Intl.NumberFormat("th-TH");

type TooltipPayloadItem = {
  value?: number;
  payload?: RpstCountDatum;
};

function RpstTooltip({
  active,
  payload,
  interactive,
  selectedName,
}: {
  active?: boolean;
  payload?: readonly TooltipPayloadItem[];
  interactive?: boolean;
  selectedName?: string | null;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;
  const isSelected = selectedName === item.name;

  return (
    <div className="rounded-xl border border-primary/15 bg-popover px-3.5 py-2.5 text-xs text-popover-foreground shadow-lg shadow-primary/10">
      <p className="font-semibold text-foreground">{item.name}</p>
      <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
        <span
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full bg-primary"
        />
        จำนวนผู้ป่วย:{" "}
        <span className="font-bold text-primary tabular-nums">
          {numberFormat.format(item.count)} ราย
        </span>
      </p>
      {interactive && (
        <p className="mt-1 text-[0.6875rem] font-medium text-primary/80">
          {isSelected
            ? "คลิกอีกครั้งเพื่อแสดงทั้งหมด"
            : "คลิกแท่งกราฟเพื่อกรองตารางด้านล่าง"}
        </p>
      )}
    </div>
  );
}

export function RpstBarChart({
  data,
  title,
  emptyMessage = "ไม่พบข้อมูลผู้ป่วยสำหรับแสดงกราฟในช่วงเงื่อนไขที่เลือก",
  startDate,
  endDate,
  selectedName = null,
  onSelectName,
}: {
  data: RpstCountDatum[];
  title: string;
  emptyMessage?: string;
  startDate?: string;
  endDate?: string;
  selectedName?: string | null;
  onSelectName?: (name: string | null) => void;
}) {
  const titleId = useId();
  const totalPatients = data.reduce((sum, item) => sum + item.count, 0);
  const minChartWidth = Math.max(520, data.length * 76);
  const interactive = Boolean(onSelectName);

  return (
    <section
      aria-labelledby={titleId}
      className="overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-sm"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/55 to-card px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <BarChart3 aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-sm font-semibold text-foreground sm:text-base"
            >
              {title}
            </h2>
            {startDate && endDate && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                ช่วงวันที่ {formatBuddhistDate(startDate)} –{" "}
                {formatBuddhistDate(endDate)} · หน่วย: ราย
                {interactive && " · คลิกแท่งกราฟเพื่อกรองตาราง"}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {selectedName && onSelectName && (
            <button
              type="button"
              onClick={() => onSelectName(null)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary px-2.5 py-1.5 font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
            >
              กำลังกรอง: {selectedName}
              <X aria-hidden="true" className="size-3.5" />
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1.5 font-semibold text-primary tabular-nums">
            <UsersRound aria-hidden="true" className="size-3.5" />
            รวม {numberFormat.format(totalPatients)} ราย
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted/70 px-2.5 py-1.5 font-medium text-muted-foreground tabular-nums">
            <Building2 aria-hidden="true" className="size-3.5 text-primary" />
            {numberFormat.format(data.length)} หน่วยบริการ
          </span>
        </div>
      </header>

      {data.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-muted-foreground">
          {emptyMessage}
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
                  content={
                    <RpstTooltip
                      interactive={interactive}
                      selectedName={selectedName}
                    />
                  }
                />
                <Bar
                  dataKey="count"
                  name="จำนวนผู้ป่วย (ราย)"
                  fill="var(--chart-1)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={48}
                  cursor={interactive ? "pointer" : undefined}
                  onClick={(barData) => {
                    if (!onSelectName) return;
                    const clickedName =
                      typeof barData?.name === "string"
                        ? barData.name
                        : typeof barData?.payload?.name === "string"
                          ? barData.payload.name
                          : null;
                    if (!clickedName) return;
                    onSelectName(
                      selectedName === clickedName ? null : clickedName,
                    );
                  }}
                >
                  {data.map((entry) => {
                    const dimmed = Boolean(
                      selectedName && entry.name !== selectedName,
                    );
                    return (
                      <Cell
                        key={entry.id || entry.name}
                        fill="var(--chart-1)"
                        fillOpacity={dimmed ? 0.3 : 1}
                      />
                    );
                  })}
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
      )}
    </section>
  );
}
