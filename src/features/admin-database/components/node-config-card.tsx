"use client";

import { Button } from "@/components/ui/button";
import type { DbNodeRole } from "@/lib/db/connection-store";
import type { NodeProbeResult } from "@/lib/db/pool-manager";
import { cn } from "@/lib/utils";
import {
  Activity,
  CheckCircle2,
  CircleAlert,
  Clock,
  Database,
  Eye,
  EyeOff,
  LoaderCircle,
  PlugZap,
  Save,
  Server,
  ShieldAlert,
} from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import type { DbTarget } from "../../../../prisma/generated/enums";
import {
  saveDatabaseNodeConfig,
  testDatabaseNodeConnection,
} from "../actions";
import type { SafeNodeConfig } from "../types";

const inputClass =
  "h-10 w-full min-w-0 rounded-xl border border-primary/15 bg-card px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15";

const labelClass = "grid min-w-0 gap-1 text-xs font-semibold text-foreground/90";

export function NodeConfigCard({
  target,
  role,
  config,
  initialProbe,
  isActiveNode,
  storageReady,
  onSaved,
}: {
  target: DbTarget;
  role: DbNodeRole;
  config: SafeNodeConfig;
  initialProbe: NodeProbeResult;
  isActiveNode: boolean;
  storageReady: boolean;
  onSaved: (message: string) => void;
}) {
  const isSlave = role === "slave";
  const [host, setHost] = useState(config.host);
  const [port, setPort] = useState(String(config.port));
  const [database, setDatabase] = useState(config.database);
  const [user, setUser] = useState(config.user);
  const [password, setPassword] = useState("");
  const [charset, setCharset] = useState(config.charset);
  const [connLimit, setConnLimit] = useState(String(config.connectionLimit));
  const [showPassword, setShowPassword] = useState(false);

  const [probe, setProbe] = useState<NodeProbeResult>(initialProbe);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [saving, startSave] = useTransition();

  async function handleTest() {
    setError("");
    setTesting(true);
    try {
      const result = await testDatabaseNodeConnection({
        target,
        role,
        host,
        port: Number(port) || 3306,
        database,
        user,
        password,
        charset,
        connectionLimit: Number(connLimit) || (isSlave ? 8 : 3),
      });
      setProbe(result);
      const roleName = isSlave ? "Slave" : "Master";
      if (result.ok) {
        toast.success(
          `เชื่อมต่อ ${target.toUpperCase()} (${roleName}) สำเร็จ (${result.latencyMs ?? 1} ms)`,
        );
      } else {
        toast.error(
          `${target.toUpperCase()} (${roleName}): ${result.error || "ไม่สามารถเชื่อมต่อได้"}`,
        );
      }
    } catch {
      const msg = "ทดสอบการเชื่อมต่อขัดข้อง กรุณาลองอีกครั้ง";
      setProbe({
        ok: false,
        latencyMs: null,
        serverVersion: null,
        latestActivity: null,
        replicaLagSeconds: null,
        recordCount: null,
        error: msg,
      });
      toast.error(msg);
    } finally {
      setTesting(false);
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData();
    formData.set("target", target);
    formData.set("role", role);
    formData.set("host", host);
    formData.set("port", port);
    formData.set("database", database);
    formData.set("user", user);
    formData.set("password", password);
    formData.set("charset", charset);
    formData.set("connectionLimit", connLimit);

    startSave(async () => {
      const result = await saveDatabaseNodeConfig(formData);
      if (result.ok) {
        setPassword("");
        onSaved(result.message);
      } else {
        setError(result.error);
        toast.error(result.error);
      }
    });
  }

  const statusTone = probe.ok
    ? "border-healthcare/25 bg-healthcare/10 text-healthcare"
    : config.configured
      ? "border-destructive/25 bg-destructive/10 text-destructive"
      : "border-primary/15 bg-muted text-muted-foreground";

  return (
    <article
      className={cn(
        "overflow-hidden rounded-2xl border bg-card shadow-xs transition-colors",
        isActiveNode
          ? isSlave
            ? "border-healthcare/35 ring-2 ring-healthcare/15"
            : "border-amber-500/45 ring-2 ring-amber-500/15"
          : "border-primary/15",
      )}
    >
      {/* Card Header */}
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-primary/10 bg-linear-to-r from-muted/65 to-card px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl",
              isSlave
                ? "bg-healthcare/12 text-healthcare"
                : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
            )}
          >
            {isSlave ? (
              <Server aria-hidden="true" className="size-5" />
            ) : (
              <Database aria-hidden="true" className="size-5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-bold text-foreground sm:text-base">
                {isSlave ? "Slave (Read Replica)" : "Master (Primary DB)"}
              </h3>
              {isActiveNode && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.65rem] font-bold",
                    isSlave
                      ? "bg-healthcare text-white"
                      : "bg-amber-500 text-white",
                  )}
                >
                  กำลังใช้งาน
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isSlave
                ? "เครื่องหลักสำหรับอ่านรายงาน/Dashboard เพื่อลดโหลดหน้างาน"
                : "เครื่องหลักของโรงพยาบาล ใช้สำรองเมื่อ Slave ล่มหรือ Replicate ค้าง"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-md border border-primary/12 bg-background px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
            {config.source === "database"
              ? "ตั้งค่าใน Admin"
              : config.source === "env"
                ? "จาก .env"
                : "ยังไม่ตั้งค่า"}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.7rem] font-semibold tabular-nums",
              statusTone,
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                probe.ok
                  ? "bg-healthcare"
                  : config.configured
                    ? "bg-destructive"
                    : "bg-muted-foreground/50",
              )}
            />
            {probe.ok
              ? `Online · ${probe.latencyMs ?? 1}ms`
              : config.configured
                ? "Offline"
                : "รอตั้งค่า"}
          </span>
        </div>
      </header>

      {/* Live Telemetry Strip */}
      <div className="border-b border-primary/10 bg-muted/25 px-4 py-2.5 text-xs sm:px-5">
        {probe.ok ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 text-healthcare font-medium">
              <CheckCircle2 aria-hidden="true" className="size-3.5" />
              เชื่อมต่อสำเร็จ
            </span>
            {probe.serverVersion && (
              <span className="tabular-nums">MySQL {probe.serverVersion}</span>
            )}
            {probe.latestActivity && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock aria-hidden="true" className="size-3.5 text-primary" />
                Visit ล่าสุด: <strong className="text-foreground">{probe.latestActivity}</strong>
              </span>
            )}
            {probe.recordCount !== null && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Activity aria-hidden="true" className="size-3.5 text-primary" />
                repeclaim:{" "}
                <strong className="text-foreground">
                  {probe.recordCount.toLocaleString("th-TH")} รายการ
                </strong>
              </span>
            )}
            {probe.replicaLagSeconds !== null && (
              <span className="tabular-nums">
                Replication Lag:{" "}
                <strong
                  className={
                    probe.replicaLagSeconds > 60
                      ? "text-destructive"
                      : "text-healthcare"
                  }
                >
                  {probe.replicaLagSeconds} วิ
                </strong>
              </span>
            )}
          </div>
        ) : (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            <ShieldAlert
              aria-hidden="true"
              className={cn(
                "size-3.5 shrink-0",
                config.configured ? "text-destructive" : "text-muted-foreground",
              )}
            />
            <span className={config.configured ? "text-destructive" : undefined}>
              {probe.error || "ยังไม่ได้ตั้งค่าการเชื่อมต่อ"}
            </span>
          </p>
        )}
      </div>

      {/* Form Fields */}
      <form onSubmit={handleSave} className="space-y-4 p-4 sm:p-5">
        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs font-medium text-destructive"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <label className={cn(labelClass, "sm:col-span-2")}>
            Host / IP Address *
            <input
              value={host}
              onChange={(event) => setHost(event.target.value)}
              required
              placeholder="เช่น 192.168.10.20"
              className={cn(inputClass, "font-mono")}
            />
          </label>

          <label className={labelClass}>
            Port *
            <input
              type="number"
              min={1}
              max={65535}
              required
              value={port}
              onChange={(event) => setPort(event.target.value)}
              className={cn(inputClass, "font-mono tabular-nums")}
            />
          </label>

          <label className={labelClass}>
            ชื่อฐานข้อมูล *
            <input
              value={database}
              onChange={(event) => setDatabase(event.target.value)}
              required
              placeholder={target === "hosxp" ? "hos" : "rcmdb"}
              className={cn(inputClass, "font-mono")}
            />
          </label>

          <label className={labelClass}>
            ชื่อผู้ใช้ (User) *
            <input
              value={user}
              onChange={(event) => setUser(event.target.value)}
              required
              autoComplete="off"
              className={cn(inputClass, "font-mono")}
            />
          </label>

          <label className={labelClass}>
            Connection Limit
            <input
              type="number"
              min={1}
              max={50}
              required
              value={connLimit}
              onChange={(event) => setConnLimit(event.target.value)}
              className={cn(inputClass, "font-mono tabular-nums")}
            />
          </label>

          <div className="grid gap-1 sm:col-span-2">
            <label
              htmlFor={`db-pass-${target}-${role}`}
              className="text-xs font-semibold text-foreground/90"
            >
              รหัสผ่าน (เข้ารหัส AES-256-GCM){" "}
              {!config.hasPassword && <span className="text-destructive">*</span>}
            </label>
            <div className="relative">
              <input
                id={`db-pass-${target}-${role}`}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required={!config.hasPassword}
                autoComplete="new-password"
                placeholder={
                  config.hasPassword
                    ? "•••••••• (เว้นว่างหากใช้รหัสเดิม)"
                    : "กรอกรหัสผ่านฐานข้อมูล"
                }
                className={cn(inputClass, "pe-10 font-mono")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
          </div>

          <label className={labelClass}>
            Charset
            <input
              value={charset}
              onChange={(event) => setCharset(event.target.value)}
              placeholder={target === "hosxp" ? "TIS620_THAI_CI" : "utf8mb4"}
              className={cn(inputClass, "font-mono")}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-primary/10 pt-3.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={testing || saving}
            onClick={() => void handleTest()}
            className="h-9.5 gap-1.5 rounded-xl border-primary/20 px-3.5 text-xs"
          >
            {testing ? (
              <LoaderCircle aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
            ) : (
              <PlugZap aria-hidden="true" className="size-3.5 text-primary" />
            )}
            ทดสอบการเชื่อมต่อ
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={saving || testing || !storageReady}
            className="h-9.5 gap-1.5 rounded-xl px-4 text-xs shadow-sm shadow-primary/15"
          >
            {saving ? (
              <LoaderCircle aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
            ) : (
              <Save aria-hidden="true" className="size-3.5" />
            )}
            บันทึกการตั้งค่า
          </Button>
        </div>
      </form>
    </article>
  );
}
