"use client";

import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
} from "@/components/ui/data-table";
import { useMemo } from "react";

export type ReportTableRow = {
  label: string;
  count: number;
};

const numberFormat = new Intl.NumberFormat("th-TH");

export function ReportDataTable({
  rows,
  unit = "ราย",
  totalLabel,
  totalCount,
}: {
  rows: ReportTableRow[];
  unit?: string;
  totalLabel?: string;
  totalCount?: number;
}) {
  const columns = useMemo<DataTableColumnDef<ReportTableRow>[]>(
    () => [
      {
        id: "index",
        header: "ลำดับ",
        enableSorting: false,
        enableHiding: false,
        meta: { label: "ลำดับ", align: "center" },
        cell: ({ row }) => (
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {numberFormat.format(row.index + 1)}
          </span>
        ),
      },
      {
        accessorKey: "label",
        meta: { label: "รายการ" },
        header: ({ column }) => (
          <SortableHeader column={column} label="รายการ" />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.original.label}
          </span>
        ),
      },
      {
        accessorKey: "count",
        meta: { label: `จำนวน (${unit})`, align: "right" },
        header: ({ column }) => (
          <SortableHeader
            column={column}
            label={`จำนวน (${unit})`}
            align="right"
          />
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-primary tabular-nums">
            {numberFormat.format(row.original.count)}
          </span>
        ),
      },
    ],
    [unit],
  );

  return (
    <DataTable
      columns={columns}
      data={rows}
      defaultPageSize={10}
      minTableWidthClass="min-w-[24rem]"
      searchPlaceholder="ค้นหารายการในรายงาน…"
      showColumnToggle={false}
      footerContent={
        totalLabel !== undefined && totalCount !== undefined ? (
          <tr>
            <td colSpan={2} className="px-4 py-3 text-end text-sm">
              {totalLabel}
            </td>
            <td className="px-4 py-3 text-end text-sm font-bold text-primary tabular-nums">
              {numberFormat.format(totalCount)} {unit}
            </td>
          </tr>
        ) : undefined
      }
    />
  );
}
