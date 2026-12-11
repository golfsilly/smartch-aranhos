"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Menu } from "@base-ui/react/menu";
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type PaginationState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

export type DataTableColumnMeta = {
  label?: string;
  align?: "left" | "right" | "center";
};

export const dataTableFeatures = tableFeatures({
  columnVisibilityFeature,
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns,
  sortFns,
  columnMeta: {} as DataTableColumnMeta,
});

export type DataTableFeatures = typeof dataTableFeatures;

export type DataTableColumnDef<
  TData extends RowData,
  TValue = unknown,
> = ColumnDef<DataTableFeatures, TData, TValue>;

export const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;
const numberFormat = new Intl.NumberFormat("th-TH");

export type DataTableFilterOption = {
  label: string;
  value: string;
};

export type DataTableFacetFilter = {
  columnId: string;
  label: string;
  options: readonly DataTableFilterOption[];
};

export function SortableHeader<TData extends RowData, TValue>({
  column,
  label,
  align = "left",
}: {
  column: Column<DataTableFeatures, TData, TValue>;
  label: string;
  align?: "left" | "right" | "center";
}) {
  const sorted = column.getIsSorted();
  return (
    <button
      type="button"
      onClick={() => column.toggleSorting(sorted === "asc")}
      className={cn(
        "group inline-flex items-center gap-1.5 rounded-md py-0.5 text-xs font-semibold tracking-tight transition-colors outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring",
        align === "right" && "ms-auto flex-row-reverse",
        align === "center" && "mx-auto",
        sorted ? "text-primary" : "text-muted-foreground",
      )}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={cn(
          "grid size-4.5 place-items-center rounded transition-colors",
          sorted
            ? "bg-primary/12 text-primary"
            : "text-muted-foreground/60 group-hover:bg-muted group-hover:text-foreground",
        )}
      >
        {sorted === "asc" ? (
          <ArrowUp className="size-3" />
        ) : sorted === "desc" ? (
          <ArrowDown className="size-3" />
        ) : (
          <ArrowUpDown className="size-3" />
        )}
      </span>
    </button>
  );
}

function getVisiblePages(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i);
  }
  const pages: (number | "ellipsis")[] = [0];
  const start = Math.max(1, currentPage - 1);
  const end = Math.min(totalPages - 2, currentPage + 1);

  if (start > 1) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 2) pages.push("ellipsis");
  pages.push(totalPages - 1);
  return pages;
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  searchPlaceholder = "ค้นหาในตาราง…",
  facetFilters = [],
  initialSorting = [],
  initialColumnVisibility = {},
  defaultPageSize = 10,
  minTableWidthClass = "min-w-[40rem]",
  emptyTitle = "ไม่พบข้อมูลในตาราง",
  emptyDescription = "ลองปรับคำค้นหาหรือล้างตัวกรองเพื่อแสดงรายการทั้งหมด",
  toolbarActions,
  footerContent,
  showColumnToggle = true,
  className,
}: {
  columns: DataTableColumnDef<TData, unknown>[];
  data: TData[];
  searchPlaceholder?: string;
  facetFilters?: readonly DataTableFacetFilter[];
  initialSorting?: SortingState;
  initialColumnVisibility?: ColumnVisibilityState;
  defaultPageSize?: (typeof PAGE_SIZE_OPTIONS)[number];
  minTableWidthClass?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbarActions?: ReactNode;
  footerContent?: ReactNode;
  showColumnToggle?: boolean;
  className?: string;
}) {
  const [sorting, setSorting] = useState<SortingState>(initialSorting);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>(initialColumnVisibility);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: defaultPageSize,
  });

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    onGlobalFilterChange: (updater) => {
      setGlobalFilter(updater);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    },
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
  });

  const filteredRowCount = table.getFilteredRowModel().rows.length;
  const totalRowCount = data.length;
  const pageIndex = table.state.pagination.pageIndex;
  const pageSize = table.state.pagination.pageSize;
  const pageCount = Math.max(1, table.getPageCount());
  const rows = table.getRowModel().rows;

  const hasActiveFilters =
    globalFilter.trim().length > 0 || columnFilters.length > 0;
  const hasActiveSorting = sorting.length > 0;
  const startRow = filteredRowCount === 0 ? 0 : pageIndex * pageSize + 1;
  const endRow = Math.min(filteredRowCount, (pageIndex + 1) * pageSize);

  const toggleableColumns = table
    .getAllColumns()
    .filter((col) => col.getCanHide());

  function resetAll() {
    setGlobalFilter("");
    setColumnFilters([]);
    setSorting(initialSorting);
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-[0_12px_34px_-26px] shadow-primary/35",
        className,
      )}
    >
      {/* Premium Toolbar */}
      <div className="flex flex-col gap-3 border-b border-primary/10 bg-linear-to-r from-muted/55 via-card to-card px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Global Search Input */}
          <div className="relative min-w-[14rem] flex-1 sm:max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-primary/70"
            />
            <input
              type="search"
              value={globalFilter}
              onChange={(event) => table.setGlobalFilter(event.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-10 w-full rounded-xl border border-primary/15 bg-card ps-9 pe-8 text-sm text-foreground shadow-2xs outline-none transition-colors placeholder:text-muted-foreground/80 hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
            />
            {globalFilter && (
              <button
                type="button"
                onClick={() => table.setGlobalFilter("")}
                aria-label="ล้างคำค้นหาในตาราง"
                className="absolute end-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            )}
          </div>

          {/* Right Controls: Facet Filters, Reset, Column Visibility, Custom Actions */}
          <div className="flex flex-wrap items-center gap-2">
            {facetFilters.map((filter) => {
              const column = table.getColumn(filter.columnId);
              if (!column) return null;
              const currentValue = String(column.getFilterValue() ?? "");

              return (
                <div key={filter.columnId} className="relative">
                  <select
                    aria-label={`กรองตาม${filter.label}`}
                    value={currentValue}
                    onChange={(event) =>
                      column.setFilterValue(event.target.value || undefined)
                    }
                    className={cn(
                      "h-10 appearance-none rounded-xl border bg-card ps-3 pe-8 text-xs font-medium shadow-2xs outline-none transition-colors hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15",
                      currentValue
                        ? "border-primary/35 bg-primary/8 text-primary"
                        : "border-primary/15 text-foreground",
                    )}
                  >
                    <option value="">{filter.label}: ทั้งหมด</option>
                    {filter.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute end-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                </div>
              );
            })}

            {(hasActiveFilters ||
              (hasActiveSorting && initialSorting.length === 0)) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetAll}
                className="h-10 gap-1.5 rounded-xl px-3 text-xs text-muted-foreground hover:text-primary"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                ล้างตัวกรอง
              </Button>
            )}

            {showColumnToggle && toggleableColumns.length > 0 && (
              <Menu.Root modal={false}>
                <Menu.Trigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-10 gap-1.5 rounded-xl border-primary/15 bg-card px-3 text-xs font-medium text-foreground hover:border-primary/30 hover:bg-muted/60"
                    />
                  }
                >
                  <SlidersHorizontal
                    aria-hidden="true"
                    className="size-3.5 text-primary"
                  />
                  คอลัมน์
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner
                    align="end"
                    sideOffset={6}
                    collisionPadding={12}
                    className="z-40"
                  >
                    <Menu.Popup className="w-52 origin-(--transform-origin) overflow-hidden rounded-2xl border border-primary/15 bg-popover p-1.5 text-popover-foreground shadow-xl shadow-primary/15 outline-none motion-safe:transition-[transform,opacity] motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0">
                      <p className="px-2.5 py-1.5 text-[0.7rem] font-semibold text-muted-foreground">
                        แสดง / ซ่อนคอลัมน์
                      </p>
                      {toggleableColumns.map((column) => {
                        const visible = column.getIsVisible();
                        const label =
                          column.columnDef.meta?.label ??
                          (typeof column.columnDef.header === "string"
                            ? column.columnDef.header
                            : column.id);
                        return (
                          <Menu.Item
                            key={column.id}
                            closeOnClick={false}
                            onClick={() => column.toggleVisibility(!visible)}
                            className="flex min-h-9 cursor-default items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium outline-none data-highlighted:bg-muted"
                          >
                            <span
                              className={cn(
                                "grid size-4 shrink-0 place-items-center rounded border transition-colors",
                                visible
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-primary/25 bg-card",
                              )}
                            >
                              {visible && (
                                <Check aria-hidden="true" className="size-3" />
                              )}
                            </span>
                            <span className="truncate">{label}</span>
                          </Menu.Item>
                        );
                      })}
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            )}

            {toolbarActions}
          </div>
        </div>
      </div>

      {/* Table Surface */}
      <div className="overflow-x-auto">
        <table
          className={cn("w-full border-collapse text-sm", minTableWidthClass)}
        >
          <thead className="border-b border-primary/12 bg-muted/45">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const align = header.column.columnDef.meta?.align ?? "left";
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      className={cn(
                        "px-4 py-3 text-xs font-semibold whitespace-nowrap text-muted-foreground",
                        align === "right" && "text-end",
                        align === "center" && "text-center",
                        align === "left" && "text-start",
                      )}
                    >
                      {header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-primary/8">
            {rows.length > 0 ? (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="transition-colors even:bg-background/35 hover:bg-primary/[0.04] motion-reduce:transition-none"
                >
                  {row.getVisibleCells().map((cell) => {
                    const align = cell.column.columnDef.meta?.align ?? "left";
                    return (
                      <td
                        key={cell.id}
                        className={cn(
                          "px-4 py-3.5 align-middle",
                          align === "right" && "text-end",
                          align === "center" && "text-center",
                          align === "left" && "text-start",
                        )}
                      >
                        <table.FlexRender cell={cell} />
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={Math.max(1, table.getVisibleLeafColumns().length)}
                  className="px-6 py-12 text-center"
                >
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                    <span className="grid size-11 place-items-center rounded-2xl bg-muted text-primary">
                      <SearchX aria-hidden="true" className="size-5" />
                    </span>
                    <p className="text-sm font-semibold text-foreground">
                      {emptyTitle}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {emptyDescription}
                    </p>
                    {hasActiveFilters && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={resetAll}
                        className="mt-1.5 rounded-xl border-primary/20 text-primary hover:bg-primary/10"
                      >
                        <RotateCcw aria-hidden="true" className="size-3.5" />
                        ล้างตัวกรองทั้งหมด
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>

          {footerContent && rows.length > 0 && (
            <tfoot className="border-t-2 border-primary/15 bg-muted/45 font-semibold">
              {footerContent}
            </tfoot>
          )}
        </table>
      </div>

      {/* Premium Pagination Footer */}
      <div className="flex flex-col gap-3 border-t border-primary/10 bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p role="status" className="tabular-nums">
          แสดง{" "}
          <span className="font-semibold text-foreground">
            {numberFormat.format(startRow)}–{numberFormat.format(endRow)}
          </span>{" "}
          จาก{" "}
          <span className="font-semibold text-foreground">
            {numberFormat.format(filteredRowCount)}
          </span>{" "}
          รายการ
          {hasActiveFilters && filteredRowCount !== totalRowCount && (
            <span className="ms-1 text-muted-foreground/80">
              (กรองจากทั้งหมด {numberFormat.format(totalRowCount)} รายการ)
            </span>
          )}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap">แสดงต่อหน้า</span>
            <div
              role="group"
              aria-label="จำนวนรายการต่อหน้า"
              className="inline-flex rounded-xl border border-primary/15 bg-card p-0.5 shadow-2xs"
            >
              {PAGE_SIZE_OPTIONS.map((size) => {
                const active = pageSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    aria-pressed={active}
                    onClick={() => table.setPageSize(size)}
                    className={cn(
                      "min-w-8 rounded-lg px-2 py-1 text-xs font-semibold tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            role="group"
            aria-label="เปลี่ยนหน้าตาราง"
            className="flex items-center gap-1"
          >
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="หน้าแรก"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.setPageIndex(0)}
              className="size-8 rounded-lg border-primary/15 bg-card"
            >
              <ChevronsLeft aria-hidden="true" className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="หน้าก่อนหน้า"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              className="size-8 rounded-lg border-primary/15 bg-card"
            >
              <ChevronLeft aria-hidden="true" className="size-3.5" />
            </Button>

            <div className="hidden items-center gap-1 sm:flex">
              {getVisiblePages(pageIndex, pageCount).map((item, idx) =>
                item === "ellipsis" ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-1.5 text-muted-foreground"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    aria-current={item === pageIndex ? "page" : undefined}
                    onClick={() => table.setPageIndex(item)}
                    className={cn(
                      "grid size-8 place-items-center rounded-lg text-xs font-semibold tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      item === pageIndex
                        ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                        : "border border-transparent text-muted-foreground hover:border-primary/15 hover:bg-card hover:text-foreground",
                    )}
                  >
                    {numberFormat.format(item + 1)}
                  </button>
                ),
              )}
            </div>

            <span className="px-1.5 font-medium text-foreground tabular-nums sm:hidden">
              {numberFormat.format(pageIndex + 1)} /{" "}
              {numberFormat.format(pageCount)}
            </span>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="หน้าถัดไป"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              className="size-8 rounded-lg border-primary/15 bg-card"
            >
              <ChevronRight aria-hidden="true" className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="หน้าสุดท้าย"
              disabled={!table.getCanNextPage()}
              onClick={() => table.setPageIndex(pageCount - 1)}
              className="size-8 rounded-lg border-primary/15 bg-card"
            >
              <ChevronsRight aria-hidden="true" className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
