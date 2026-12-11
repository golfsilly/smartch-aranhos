import type { DbNodeRole } from "@/lib/db/connection-store";
import type { NodeProbeResult, TargetRuntimeStatus } from "@/lib/db/pool-manager";
import type { DbRoutingMode, DbTarget } from "../../../prisma/generated/enums";

export type SafeNodeConfig = {
  host: string;
  port: number;
  database: string;
  user: string;
  hasPassword: boolean;
  charset: string;
  connectionLimit: number;
  source: "database" | "env" | "unconfigured";
  configured: boolean;
};

export type AdminTargetOverview = {
  target: DbTarget;
  label: string;
  thaiLabel: string;
  description: string;
  mode: DbRoutingMode;
  runtime: TargetRuntimeStatus;
  slave: SafeNodeConfig;
  master: SafeNodeConfig;
  slaveProbe: NodeProbeResult;
  masterProbe: NodeProbeResult;
  estimatedLagSeconds: number | null;
  updatedByName: string | null;
  updatedAt: string | null;
  storageReady: boolean;
};

export type DatabaseAuditLogRow = {
  id: string;
  target: DbTarget;
  action: string;
  previousMode: DbRoutingMode | null;
  nextMode: DbRoutingMode | null;
  summary: string;
  reason: string | null;
  actorName: string;
  createdAt: string;
};

export type AdminDatabaseDashboardData = {
  targets: Record<DbTarget, AdminTargetOverview>;
  auditLogs: DatabaseAuditLogRow[];
  storageReady: boolean;
};

export type DatabaseNodeDraft = {
  target: DbTarget;
  role: DbNodeRole;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  charset: string;
  connectionLimit: number;
};

export type AdminDbActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

export const dbModeMeta: Record<
  DbRoutingMode,
  {
    label: string;
    shortLabel: string;
    description: string;
  }
> = {
  slave: {
    label: "Slave Only (แนะนำ)",
    shortLabel: "Slave",
    description: "อ่านข้อมูลจากเครื่อง Slave เท่านั้น ปกป้องเครื่อง Master หน้างาน 100%",
  },
  auto: {
    label: "Auto Failover",
    shortLabel: "Auto",
    description: "อ่านจาก Slave เป็นหลัก หาก Slave ล่มจะสลับไป Master อัตโนมัติ (Circuit Breaker 60 วิ)",
  },
  master: {
    label: "Force Master (ชั่วคราว)",
    shortLabel: "Master",
    description: "บังคับอ่านจากเครื่อง Master โดยตรง ใช้เฉพาะกรณี Slave ล่มหรือ Replicate ค้าง",
  },
};

export const dbTargetLabels: Record<DbTarget, string> = {
  hosxp: "HOSxP",
  rcm: "RCM / E-Claim",
};
