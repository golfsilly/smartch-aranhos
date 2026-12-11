"use client";

import { Button } from "@/components/ui/button";
import {
  DataTable,
  SortableHeader,
  type DataTableColumnDef,
  type DataTableFacetFilter,
} from "@/components/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Database,
  History,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import type { DbRoutingMode, DbTarget } from "../../../../prisma/generated/enums";
import {
  resetDatabaseTargetToEnv,
  switchDatabaseRoutingMode,
} from "../actions";
import {
  dbModeMeta,
  dbTargetLabels,
  type AdminDatabaseDashboardData,
  type DatabaseAuditLogRow,
} from "../types";
import { NodeConfigCard } from "./node-config-card";

const modeOrder: readonly DbRoutingMode[] = ["slave", "auto", "master"];

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.valueOf())) return "–";
  const day = formatBuddhistDate(iso.slice(0, 10));
  const time = new Intl.DateTimeFormat("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "Asia/Bangkok",
  }).format(date);
  return `${day} ${time}`;
}

export function AdminDatabaseDashboard({
  data,
}: {
  data: AdminDatabaseDashboardData;
}) {
  const router = useRouter();
  const [activeTarget, setActiveTarget] = useState<DbTarget>("hosxp");
  const [refreshing, startRefresh] = useTransition();
  const [switching, startSwitch] = useTransition();

  const [pendingMode, setPendingMode] = useState<DbRoutingMode | null>(null);
  const [switchReason, setSwitchReason] = useState("");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const current = data.targets[activeTarget];

  function handleSuccess(message: string) {
    toast.success(message);
    startRefresh(() => {
      router.refresh();
    });
  }

  function handleConfirmSwitch() {
    if (!pendingMode) return;
    const formData = new FormData();
    formData.set("target", activeTarget);
    formData.set("mode", pendingMode);
    formData.set("reason", switchReason);

    startSwitch(async () => {
      const result = await switchDatabaseRoutingMode(formData);
      if (result.ok) {
        setPendingMode(null);
        setSwitchReason("");
        handleSuccess(result.message);
      } else {
        setPendingMode(null);
        toast.error(result.error);
      }
    });
  }

  function handleResetToEnv() {
    startSwitch(async () => {
      const result = await resetDatabaseTargetToEnv(activeTarget);
      setConfirmResetOpen(false);
      if (result.ok) {
        handleSuccess(result.message);
      } else {
        toast.error(result.error);
      }
    });
  }

  const auditColumns = useMemo<DataTableColumnDef<DatabaseAuditLogRow>[]>(
    () => [
      {
        accessorKey: "createdAt",
        meta: { label: "วัน-เวลา" },
        header: ({ column }) => (
          <SortableHeader column={column} label="วัน-เวลา" />
        ),
        cell: ({ row }) => (
          <time
            dateTime={row.original.createdAt}
            className="text-xs whitespace-nowrap text-muted-foreground tabular-nums"
          >
            {formatDateTime(row.original.createdAt)}
          </time>
        ),
      },
      {
        accessorKey: "target",
        filterFn: "equalsString",
        meta: { label: "ฐานข้อมูล" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ฐานข้อมูล" />
        ),
        cell: ({ row }) => (
          <span
            className={cn(
              "inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
              row.original.target === "hosxp"
                ? "border-primary/20 bg-primary/10 text-primary"
                : "border-healthcare/25 bg-healthcare/10 text-healthcare",
            )}
          >
            {dbTargetLabels[row.original.target]}
          </span>
        ),
      },
      {
        accessorKey: "summary",
        meta: { label: "รายละเอียดการดำเนินการ" },
        header: "รายละเอียดการดำเนินการ",
        cell: ({ row }) => (
          <div className="min-w-[14rem]">
            <p className="text-xs font-semibold text-foreground">
              {row.original.summary}
            </p>
            {row.original.reason && (
              <p className="mt-0.5 text-[0.7rem] text-muted-foreground">
                เหตุผล: {row.original.reason}
              </p>
            )}
          </div>
        ),
      },
      {
        id: "transition",
        accessorFn: (row) => `${row.previousMode ?? ""} ${row.nextMode ?? ""}`,
        meta: { label: "โหมด", align: "center" },
        header: "โหมด",
        cell: ({ row }) => {
          const prev = row.original.previousMode;
          const next = row.original.nextMode;
          if (!next) return <span className="text-xs text-muted-foreground">–</span>;
          return (
            <span className="inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap">
              {prev && prev !== next && (
                <>
                  <span className="text-muted-foreground">
                    {dbModeMeta[prev].shortLabel}
                  </span>
                  <ArrowRight aria-hidden="true" className="size-3 text-muted-foreground" />
                </>
              )}
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[0.6875rem]",
                  next === "master"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                    : next === "auto"
                      ? "bg-primary/12 text-primary"
                      : "bg-healthcare/12 text-healthcare",
                )}
              >
                {dbModeMeta[next].shortLabel}
              </span>
            </span>
          );
        },
      },
      {
        accessorKey: "actorName",
        meta: { label: "ผู้ดำเนินการ" },
        header: ({ column }) => (
          <SortableHeader column={column} label="ผู้ดำเนินการ" />
        ),
        cell: ({ row }) => (
          <span className="text-xs font-medium whitespace-nowrap text-foreground">
            {row.original.actorName}
          </span>
        ),
      },
    ],
    [],
  );

  const auditFacetFilters = useMemo<DataTableFacetFilter[]>(
    () => [
      {
        columnId: "target",
        label: "ฐานข้อมูล",
        options: [
          { label: "HOSxP", value: "hosxp" },
          { label: "RCM / E-Claim", value: "rcm" },
        ],
      },
    ],
    [],
  );

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6">
      {/* Hero Banner */}
      <header className="relative isolate overflow-hidden rounded-3xl border border-primary/15 bg-linear-to-br from-primary via-primary to-secondary p-6 text-primary-foreground shadow-lg shadow-primary/15 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-16 -top-16 size-64 rounded-full bg-white/10 blur-3xl"
        />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/12 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Database aria-hidden="true" className="size-3.5" />
              Database Routing · Master / Slave High Availability
            </div>
            <h1 className="text-2xl leading-tight font-bold tracking-tight sm:text-3xl">
              จัดการการเชื่อมต่อฐานข้อมูล (HOSxP &amp; RCM)
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-white/85">
              ตั้งค่าโหนด Master / Slave เข้ารหัสรหัสผ่านด้วย AES-256-GCM ทดสอบการเชื่อมต่อแบบเรียลไทม์
              และสลับโหมดการทำงานได้ทันทีโดยไม่ต้องรีสตาร์ทเซิร์ฟเวอร์ (ทุกโหนดบังคับ Read-Only)
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={refreshing}
            onClick={() => startRefresh(() => router.refresh())}
            className="h-11 shrink-0 gap-2 rounded-xl border-white/25 bg-white/10 px-4 text-white hover:bg-white/20 hover:text-white"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-4", refreshing && "motion-safe:animate-spin")}
            />
            ตรวจสถานะทุกโหนดใหม่
          </Button>
        </div>
      </header>

      {/* Migration warning if table hasn't been created yet */}
      {!data.storageReady && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-950 dark:text-amber-200"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p className="font-bold">
              ยังไม่ได้สร้างตารางตั้งค่าฐานข้อมูลใน Auth DB (ระบบกำลังใช้ค่าจาก .env ชั่วคราว)
            </p>
            <p className="text-xs leading-relaxed opacity-90">
              รันคำสั่ง{" "}
              <code className="rounded bg-black/10 px-1.5 py-0.5 font-mono font-semibold">
                pnpm auth:migrate
              </code>{" "}
              เพื่อสร้างตาราง <code className="font-mono">DatabaseTargetConfig</code> และ{" "}
              <code className="font-mono">DatabaseSwitchLog</code> จากนั้นรีเฟรชหน้านี้เพื่อเปิดใช้งานการบันทึกและสลับโหมด
            </p>
          </div>
        </div>
      )}

      {/* Target Selector Tabs: HOSxP vs RCM */}
      <div
        role="tablist"
        aria-label="เลือกฐานข้อมูลที่ต้องการจัดการ"
        className="grid gap-3 sm:grid-cols-2"
      >
        {(["hosxp", "rcm"] as const).map((targetKey) => {
          const item = data.targets[targetKey];
          const selected = activeTarget === targetKey;
          const usingMaster = item.runtime.activeRole === "master";

          return (
            <button
              key={targetKey}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTarget(targetKey)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-2xl border p-4 text-start transition-all focus-visible:outline-2 focus-visible:outline-ring",
                selected
                  ? "border-primary bg-card shadow-md shadow-primary/10 ring-2 ring-primary/15"
                  : "border-primary/12 bg-card/70 hover:border-primary/25 hover:bg-card",
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    "grid size-11 shrink-0 place-items-center rounded-xl",
                    selected
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                      : "bg-primary/10 text-primary",
                  )}
                >
                  <Database aria-hidden="true" className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground sm:text-base">
                    {item.thaiLabel}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          item.slaveProbe.ok ? "bg-healthcare" : "bg-destructive/70",
                        )}
                      />
                      Slave
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          item.masterProbe.ok
                            ? "bg-healthcare"
                            : item.master.configured
                              ? "bg-destructive/70"
                              : "bg-muted-foreground/40",
                        )}
                      />
                      Master
                    </span>
                  </div>
                </div>
              </div>

              <span
                className={cn(
                  "shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap",
                  usingMaster
                    ? "border-amber-500/35 bg-amber-500/15 text-amber-700 dark:text-amber-400"
                    : item.mode === "auto"
                      ? "border-primary/25 bg-primary/10 text-primary"
                      : "border-healthcare/25 bg-healthcare/12 text-healthcare",
                )}
              >
                {item.runtime.failoverActive
                  ? "Failover → Master"
                  : dbModeMeta[item.mode].shortLabel}
              </span>
            </button>
          );
        })}
      </div>

      {/* Warning banner if Master is currently active */}
      {current.runtime.activeRole === "master" && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-950 dark:text-amber-200 sm:text-sm"
        >
          <span className="flex items-center gap-2.5">
            <AlertTriangle aria-hidden="true" className="size-4.5 shrink-0 text-amber-600" />
            <span>
              <strong>{current.label}</strong> กำลังอ่านข้อมูลจาก{" "}
              <strong>เครื่อง Master</strong>{" "}
              {current.runtime.failoverActive
                ? "(Auto-Failover ทำงานเนื่องจาก Slave ขัดข้องชั่วคราว)"
                : "(โหมด Force Master — ควรสลับกลับเป็น Slave เมื่อเครื่อง Slave กลับมาปกติ)"}
            </span>
          </span>
          {current.mode === "master" && current.slave.configured && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setPendingMode("slave")}
              className="h-8 rounded-lg border-amber-600/35 bg-card px-3 text-xs font-semibold text-amber-900 hover:bg-amber-500/15 dark:text-amber-200"
            >
              สลับกลับเป็น Slave
            </Button>
          )}
        </div>
      )}

      {/* Routing Mode Switcher Section */}
      <section className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-xs">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/55 to-card px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-bold text-foreground sm:text-base">
              โหมดการเชื่อมต่อของ {current.label}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {current.description}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {current.estimatedLagSeconds !== null && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums",
                  current.estimatedLagSeconds > 120
                    ? "bg-destructive/10 text-destructive"
                    : "bg-healthcare/10 text-healthcare",
                )}
              >
                <Clock aria-hidden="true" className="size-3.5" />
                Slave ห่างจาก Master ~{current.estimatedLagSeconds} วิ
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!data.storageReady || switching}
              onClick={() => setConfirmResetOpen(true)}
              className="h-8 gap-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              คืนค่า .env
            </Button>
          </div>
        </header>

        <div className="grid gap-3 p-4 sm:grid-cols-3 sm:p-5">
          {modeOrder.map((modeKey) => {
            const meta = dbModeMeta[modeKey];
            const selected = current.mode === modeKey;
            const Icon =
              modeKey === "slave"
                ? Server
                : modeKey === "auto"
                  ? Sparkles
                  : Zap;
            const disabledBecauseMissing =
              (modeKey === "master" && !current.master.configured) ||
              (modeKey === "slave" && !current.slave.configured);

            return (
              <button
                key={modeKey}
                type="button"
                disabled={selected || !data.storageReady || disabledBecauseMissing}
                onClick={() => setPendingMode(modeKey)}
                className={cn(
                  "flex flex-col items-start rounded-2xl border p-4 text-start transition-all focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-default",
                  selected
                    ? modeKey === "master"
                      ? "border-amber-500 bg-amber-500/[0.07] ring-2 ring-amber-500/20"
                      : modeKey === "auto"
                        ? "border-primary bg-primary/[0.06] ring-2 ring-primary/15"
                        : "border-healthcare bg-healthcare/[0.07] ring-2 ring-healthcare/20"
                    : disabledBecauseMissing
                      ? "border-dashed border-primary/15 bg-muted/25 opacity-60"
                      : "border-primary/15 bg-card hover:border-primary/35 hover:bg-muted/35",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={cn(
                      "grid size-9 place-items-center rounded-xl",
                      modeKey === "master"
                        ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                        : modeKey === "auto"
                          ? "bg-primary/12 text-primary"
                          : "bg-healthcare/12 text-healthcare",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4.5" />
                  </span>
                  {selected ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-0.5 text-[0.65rem] font-bold text-background">
                      <ShieldCheck aria-hidden="true" className="size-3" />
                      โหมดปัจจุบัน
                    </span>
                  ) : disabledBecauseMissing ? (
                    <span className="text-[0.6875rem] font-medium text-muted-foreground">
                      กรอกค่าโหนดก่อน
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-primary">
                      เลือกโหมดนี้ →
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm font-bold text-foreground">
                  {meta.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {meta.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Side-by-Side Slave & Master Config Cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        <NodeConfigCard
          key={`${activeTarget}-slave-${current.updatedAt ?? "init"}`}
          target={activeTarget}
          role="slave"
          config={current.slave}
          initialProbe={current.slaveProbe}
          isActiveNode={current.runtime.activeRole === "slave"}
          storageReady={data.storageReady}
          onSaved={handleSuccess}
        />
        <NodeConfigCard
          key={`${activeTarget}-master-${current.updatedAt ?? "init"}`}
          target={activeTarget}
          role="master"
          config={current.master}
          initialProbe={current.masterProbe}
          isActiveNode={current.runtime.activeRole === "master"}
          storageReady={data.storageReady}
          onSaved={handleSuccess}
        />
      </div>

      {/* Audit Log TanStack DataTable */}
      <section aria-labelledby="db-audit-log-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="db-audit-log-title"
            className="flex items-center gap-2 text-base font-bold tracking-tight sm:text-lg"
          >
            <History aria-hidden="true" className="size-5 text-primary" />
            ประวัติการสลับและแก้ไขฐานข้อมูล ({data.auditLogs.length} รายการล่าสุด)
          </h2>
        </div>

        <DataTable
          columns={auditColumns}
          data={data.auditLogs}
          defaultPageSize={10}
          minTableWidthClass="min-w-[52rem]"
          searchPlaceholder="ค้นหาผู้ดำเนินการ รายละเอียด หรือเหตุผล…"
          facetFilters={auditFacetFilters}
          emptyTitle="ยังไม่มีประวัติการสลับฐานข้อมูล"
          emptyDescription="เมื่อผู้ดูแลระบบบันทึกการตั้งค่าหรือสลับโหมด Master/Slave ประวัติจะถูกบันทึกไว้ที่นี่"
        />
      </section>

      {/* Confirm Mode Switch Dialog */}
      <Dialog
        open={Boolean(pendingMode)}
        onOpenChange={(open) => {
          if (!open) {
            setPendingMode(null);
            setSwitchReason("");
          }
        }}
      >
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-violet-950/45 supports-backdrop-filter:backdrop-blur-[2px]"
          className="max-w-[min(29rem,calc(100%-1.5rem))] gap-0 overflow-hidden rounded-3xl p-0 shadow-2xl"
        >
          <div className="space-y-4 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-2xl",
                  pendingMode === "master"
                    ? "bg-amber-500/15 text-amber-600"
                    : "bg-primary/12 text-primary",
                )}
              >
                {pendingMode === "master" ? (
                  <AlertTriangle aria-hidden="true" className="size-5" />
                ) : (
                  <Database aria-hidden="true" className="size-5" />
                )}
              </span>
              <div className="min-w-0 space-y-1">
                <DialogTitle className="text-base font-bold">
                  ยืนยันการสลับโหมด {current.label}
                </DialogTitle>
                <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                  สลับจาก{" "}
                  <strong className="text-foreground">
                    {dbModeMeta[current.mode].label}
                  </strong>{" "}
                  เป็น{" "}
                  <strong className="text-foreground">
                    {pendingMode ? dbModeMeta[pendingMode].label : ""}
                  </strong>{" "}
                  จะมีผลทันทีกับทุกคำขอและล้าง cache ตัวชี้วัด
                </DialogDescription>
              </div>
            </div>

            {pendingMode === "master" && (
              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-950 dark:text-amber-200">
                <strong>คำเตือน:</strong> โหมด Master จะดึงข้อมูลจากเครื่องหลักโดยตรง
                ระบบได้จำกัดจำนวน connection และบังคับ Read-Only ไว้แล้ว แต่ควรสลับกลับเป็น Slave ทันทีที่เครื่อง Slave พร้อมใช้งาน
              </p>
            )}

            <label className="grid gap-1.5 text-xs font-semibold">
              เหตุผลในการสลับ (บันทึกใน Audit Log — ไม่บังคับ)
              <input
                value={switchReason}
                onChange={(event) => setSwitchReason(event.target.value)}
                maxLength={255}
                placeholder="เช่น เครื่อง Slave ปิดปรับปรุง / Replicate ล่าช้า"
                className="h-10 rounded-xl border border-primary/15 bg-card px-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15"
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={switching}
                onClick={() => {
                  setPendingMode(null);
                  setSwitchReason("");
                }}
                className="rounded-xl"
              >
                ยกเลิก
              </Button>
              <Button
                type="button"
                disabled={switching}
                onClick={handleConfirmSwitch}
                className={cn(
                  "gap-2 rounded-xl",
                  pendingMode === "master" &&
                    "bg-amber-600 text-white hover:bg-amber-700",
                )}
              >
                {switching && (
                  <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                )}
                ยืนยันสลับโหมด
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm Reset to .env Dialog */}
      <Dialog open={confirmResetOpen} onOpenChange={setConfirmResetOpen}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="bg-violet-950/45 supports-backdrop-filter:backdrop-blur-[2px]"
          className="max-w-[min(26rem,calc(100%-1.5rem))] gap-0 overflow-hidden rounded-3xl p-0 shadow-2xl"
        >
          <div className="space-y-4 p-5 sm:p-6">
            <div className="space-y-1.5">
              <DialogTitle className="text-base font-bold">
                คืนค่าการเชื่อมต่อ {current.label} เป็นค่า .env?
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                การตั้งค่า Host, User, Password และโหมดที่บันทึกผ่านหน้า Admin ของ{" "}
                {current.label} จะถูกล้างออก และกลับไปใช้ค่าเริ่มต้นจากไฟล์ .env (โหมด Slave)
              </DialogDescription>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={switching}
                onClick={() => setConfirmResetOpen(false)}
                className="rounded-xl"
              >
                ยกเลิก
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={switching}
                onClick={handleResetToEnv}
                className="gap-2 rounded-xl"
              >
                {switching && (
                  <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
                )}
                ยืนยันคืนค่า .env
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
