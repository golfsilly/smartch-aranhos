"use client";

import { cn } from "@/lib/utils";
import { Tooltip } from "@base-ui/react/tooltip";
import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type ConnectionState = {
  status: "checking" | "connected" | "offline";
  latencyMs: number | null;
  checkedAt: string | null;
  activeRole: "slave" | "master";
  mode: "slave" | "auto" | "master";
  failoverActive: boolean;
};

type HealthResponse = {
  connected?: boolean;
  latencyMs?: number | null;
  checkedAt?: string | null;
  activeRole?: "slave" | "master";
  mode?: "slave" | "auto" | "master";
  failoverActive?: boolean;
};

const POLL_INTERVAL_MS = 60_000;

const timeFormat = new Intl.DateTimeFormat("th-TH", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function formatCheckedTime(iso: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isFinite(date.valueOf()) ? timeFormat.format(date) : null;
}

export function HosxpStatusBadge({ collapsed = false }: { collapsed?: boolean }) {
  const [state, setState] = useState<ConnectionState>({
    status: "checking",
    latencyMs: null,
    checkedAt: null,
    activeRole: "slave",
    mode: "slave",
    failoverActive: false,
  });
  const [refreshing, setRefreshing] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const checkHealth = useCallback(async (notify = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/hosxp/health", {
        cache: "no-store",
        signal: controller.signal,
      });

      if (!response.ok) {
        setState((prev) => ({
          ...prev,
          status: "offline",
          latencyMs: null,
          checkedAt: new Date().toISOString(),
        }));
        if (notify) toast.error("ไม่สามารถเชื่อมต่อฐานข้อมูล HOSxP ได้");
        return;
      }

      const data = (await response.json()) as HealthResponse;
      const activeRole = data.activeRole === "master" ? "master" : "slave";
      const latencyMs = typeof data.latencyMs === "number" ? data.latencyMs : null;

      setState({
        status: data.connected ? "connected" : "offline",
        latencyMs,
        checkedAt: data.checkedAt ?? new Date().toISOString(),
        activeRole,
        mode:
          data.mode === "master" || data.mode === "auto" ? data.mode : "slave",
        failoverActive: Boolean(data.failoverActive),
      });

      if (notify) {
        if (data.connected) {
          const roleLabel = activeRole === "master" ? "Master" : "Slave";
          toast.success(
            `เชื่อมต่อ HOSxP (${roleLabel}) ปกติ${latencyMs !== null ? ` · ${latencyMs} ms` : ""}`,
          );
        } else {
          toast.error("ไม่สามารถเชื่อมต่อฐานข้อมูล HOSxP ได้");
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setState((prev) => ({
        ...prev,
        status: "offline",
        latencyMs: null,
        checkedAt: new Date().toISOString(),
      }));
      if (notify) toast.error("ตรวจสอบการเชื่อมต่อ HOSxP ไม่สำเร็จ");
    } finally {
      if (abortRef.current === controller) {
        setRefreshing(false);
      }
    }
  }, []);

  function handleManualRefresh() {
    setRefreshing(true);
    void checkHealth(true);
  }

  useEffect(() => {
    const initialTimer = window.setTimeout(() => {
      void checkHealth();
    }, 0);

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void checkHealth();
      }
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [checkHealth]);

  const checkedTime = formatCheckedTime(state.checkedAt);
  const isMaster = state.activeRole === "master";
  const nodeName = isMaster ? "Master" : "Slave";

  const label =
    state.status === "connected"
      ? `HOSxP · ${nodeName}`
      : state.status === "offline"
        ? "HOSxP Offline"
        : "กำลังตรวจ HOSxP…";

  const tooltipText =
    state.status === "connected"
      ? `เชื่อมต่อ HOSxP (${nodeName}${state.failoverActive ? " · Auto-Failover" : ""})${state.latencyMs !== null ? ` · ${state.latencyMs} ms` : ""}${checkedTime ? ` · ล่าสุด ${checkedTime}` : ""} · คลิกเพื่อตรวจซ้ำ`
      : state.status === "offline"
        ? `ไม่สามารถเชื่อมต่อ HOSxP (${nodeName})${checkedTime ? ` · ล่าสุด ${checkedTime}` : ""} · คลิกเพื่อลองใหม่`
        : "กำลังตรวจสอบการเชื่อมต่อฐานข้อมูล HOSxP…";

  const dotClass =
    state.status === "connected"
      ? isMaster
        ? "bg-amber-500 ring-amber-500/20"
        : "bg-healthcare ring-healthcare/15"
      : state.status === "offline"
        ? "bg-destructive ring-destructive/20"
        : "bg-amber-500 ring-amber-500/20 motion-safe:animate-pulse";

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        render={
          <button
            type="button"
            onClick={handleManualRefresh}
            aria-label={tooltipText}
            className={cn(
              "group flex min-w-0 items-center rounded-lg text-start transition-colors hover:bg-card focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none",
              collapsed ? "justify-center p-2" : "gap-2 px-2 py-1.5",
            )}
          />
        }
      >
        <span
          aria-hidden="true"
          className={cn("size-2 shrink-0 rounded-full ring-4", dotClass)}
        />
        {!collapsed && (
          <>
            <span
              className={cn(
                "truncate text-[0.7rem] font-medium",
                state.status === "offline"
                  ? "text-destructive"
                  : state.status === "connected" && isMaster
                    ? "font-semibold text-amber-700 dark:text-amber-400"
                    : "text-muted-foreground group-hover:text-foreground",
              )}
            >
              {label}
            </span>
            {state.status === "connected" && state.latencyMs !== null && (
              <span className="shrink-0 text-[0.65rem] text-muted-foreground/75 tabular-nums">
                {state.latencyMs}ms
              </span>
            )}
            <RefreshCw
              aria-hidden="true"
              className={cn(
                "size-3 shrink-0 text-muted-foreground/60 transition-opacity group-hover:opacity-100",
                refreshing
                  ? "opacity-100 motion-safe:animate-spin"
                  : "opacity-0",
              )}
            />
          </>
        )}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner
          side={collapsed ? "right" : "top"}
          sideOffset={8}
          className="z-50"
        >
          <Tooltip.Popup className="max-w-72 rounded-lg border border-primary/15 bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg motion-safe:transition-[transform,opacity] motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0">
            {tooltipText}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
