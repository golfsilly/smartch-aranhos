import "server-only";

import { getAuthPrisma } from "@/lib/auth/prisma";
import {
  getResolvedTargetConfig,
  type ResolvedNodeConfig,
} from "@/lib/db/connection-store";
import { getTargetRuntimeStatus, probeNodeHealth } from "@/lib/db/pool-manager";
import type { DbTarget } from "../../../prisma/generated/enums";
import type {
  AdminDatabaseDashboardData,
  AdminTargetOverview,
  DatabaseAuditLogRow,
  SafeNodeConfig,
} from "./types";

function toSafeNodeConfig(node: ResolvedNodeConfig): SafeNodeConfig {
  return {
    host: node.host,
    port: node.port,
    database: node.database,
    user: node.user,
    hasPassword: Boolean(node.password),
    charset: node.charset,
    connectionLimit: node.connectionLimit,
    source: node.source,
    configured: node.configured,
  };
}

function computeEstimatedLagSeconds(
  masterActivity: string | null,
  slaveActivity: string | null,
  directReplicaLag: number | null,
): number | null {
  if (directReplicaLag !== null) return directReplicaLag;
  if (!masterActivity || !slaveActivity) return null;

  const masterTime = Date.parse(masterActivity.replace(" ", "T") + "+07:00");
  const slaveTime = Date.parse(slaveActivity.replace(" ", "T") + "+07:00");
  if (!Number.isFinite(masterTime) || !Number.isFinite(slaveTime)) return null;
  return Math.max(0, Math.round((masterTime - slaveTime) / 1000));
}

async function buildTargetOverview(
  target: DbTarget,
  meta: { label: string; thaiLabel: string; description: string },
): Promise<AdminTargetOverview> {
  const [config, runtime] = await Promise.all([
    getResolvedTargetConfig(target, { bypassCache: true }),
    getTargetRuntimeStatus(target),
  ]);

  const [slaveProbe, masterProbe] = await Promise.all([
    probeNodeHealth(target, "slave", config.slave),
    probeNodeHealth(target, "master", config.master),
  ]);

  const estimatedLagSeconds =
    target === "hosxp"
      ? computeEstimatedLagSeconds(
          masterProbe.latestActivity,
          slaveProbe.latestActivity,
          slaveProbe.replicaLagSeconds,
        )
      : slaveProbe.replicaLagSeconds;

  return {
    target,
    label: meta.label,
    thaiLabel: meta.thaiLabel,
    description: meta.description,
    mode: config.mode,
    runtime,
    slave: toSafeNodeConfig(config.slave),
    master: toSafeNodeConfig(config.master),
    slaveProbe,
    masterProbe,
    estimatedLagSeconds,
    updatedByName: config.updatedByName,
    updatedAt: config.updatedAt,
    storageReady: config.storageReady,
  };
}

export async function getAdminDatabaseDashboardData(): Promise<AdminDatabaseDashboardData> {
  const [hosxp, rcm] = await Promise.all([
    buildTargetOverview("hosxp", {
      label: "HOSxP",
      thaiLabel: "ฐานข้อมูลโรงพยาบาล (HOSxP)",
      description:
        "ใช้สำหรับทะเบียนผู้ป่วยทั้ง 9 กลุ่มโรค, เวชระเบียน EMR, รายงาน CT Scan และตัวชี้วัด KPI",
    }),
    buildTargetOverview("rcm", {
      label: "RCM / E-Claim",
      thaiLabel: "ฐานข้อมูลส่งเบิก E-Claim (rcmdb)",
      description:
        "ใช้สำหรับทะเบียนผู้ป่วยส่งเบิก E-Claim ที่ได้รับเงินแล้ว (repeclaim)",
    }),
  ]);

  let auditLogs: DatabaseAuditLogRow[] = [];
  const storageReady = hosxp.storageReady && rcm.storageReady;

  if (storageReady) {
    try {
      const prisma = getAuthPrisma();
      const rows = await prisma.databaseSwitchLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      auditLogs = rows.map((row) => ({
        id: row.id,
        target: row.target,
        action: row.action,
        previousMode: row.previousMode,
        nextMode: row.nextMode,
        summary: row.summary,
        reason: row.reason,
        actorName: row.actorName,
        createdAt: row.createdAt.toISOString(),
      }));
    } catch {
      auditLogs = [];
    }
  }

  return {
    targets: { hosxp, rcm },
    auditLogs,
    storageReady,
  };
}
