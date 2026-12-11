"use server";

import { getAuthPrisma } from "@/lib/auth/prisma";
import { getAdminSession } from "@/lib/auth/session";
import {
  getResolvedTargetConfig,
  type DbNodeRole,
} from "@/lib/db/connection-store";
import {
  probeNodeHealth,
  resetTargetPools,
  type NodeProbeResult,
} from "@/lib/db/pool-manager";
import { encryptDbSecret } from "@/lib/db/secret-cipher";
import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { DbRoutingMode, DbTarget } from "../../../prisma/generated/enums";
import {
  dbModeMeta,
  dbTargetLabels,
  type AdminDbActionResult,
  type DatabaseNodeDraft,
} from "./types";

const validTargets = new Set<string>(Object.values(DbTarget));
const validModes = new Set<string>(Object.values(DbRoutingMode));
const charsetPattern = /^[a-zA-Z0-9_]{3,40}$/;
const dbNamePattern = /^[a-zA-Z0-9_-]{1,100}$/;

function isDbTarget(value: string): value is DbTarget {
  return validTargets.has(value);
}

function isDbMode(value: string): value is DbRoutingMode {
  return validModes.has(value);
}

function isNodeRole(value: string): value is DbNodeRole {
  return value === "slave" || value === "master";
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  return code === "P2021" || code === "P2022";
}

export async function testDatabaseNodeConnection(
  draft: DatabaseNodeDraft,
): Promise<NodeProbeResult> {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      latencyMs: null,
      serverVersion: null,
      latestActivity: null,
      replicaLagSeconds: null,
      recordCount: null,
      error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบ",
    };
  }

  if (!isDbTarget(draft.target) || !isNodeRole(draft.role)) {
    return {
      ok: false,
      latencyMs: null,
      serverVersion: null,
      latestActivity: null,
      replicaLagSeconds: null,
      recordCount: null,
      error: "ข้อมูลเป้าหมายฐานข้อมูลไม่ถูกต้อง",
    };
  }

  const host = draft.host.trim();
  const database = draft.database.trim();
  const user = draft.user.trim();
  const port = Number(draft.port);
  const charset = draft.charset.trim() || (draft.target === "hosxp" ? "TIS620_THAI_CI" : "utf8mb4");
  const connectionLimit = Number(draft.connectionLimit) || (draft.role === "slave" ? 8 : 3);

  const currentConfig = await getResolvedTargetConfig(draft.target, {
    bypassCache: true,
  });
  const savedNode = currentConfig[draft.role];
  const password = draft.password ? draft.password : savedNode.password;

  if (!host || !database || !user || !password) {
    return {
      ok: false,
      latencyMs: null,
      serverVersion: null,
      latestActivity: null,
      replicaLagSeconds: null,
      recordCount: null,
      error: "กรุณากรอก Host, ชื่อฐานข้อมูล, ชื่อผู้ใช้ และรหัสผ่านให้ครบถ้วน",
    };
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return {
      ok: false,
      latencyMs: null,
      serverVersion: null,
      latestActivity: null,
      replicaLagSeconds: null,
      recordCount: null,
      error: "หมายเลข Port ต้องอยู่ระหว่าง 1–65535",
    };
  }

  return probeNodeHealth(draft.target, draft.role, {
    host,
    port,
    database,
    user,
    password,
    charset,
    connectionLimit,
    source: "database",
    configured: true,
  });
}

export async function saveDatabaseNodeConfig(
  form: FormData,
): Promise<AdminDbActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการแก้ไขการตั้งค่าฐานข้อมูล" };
  }

  const target = String(form.get("target") ?? "");
  const role = String(form.get("role") ?? "");
  const host = String(form.get("host") ?? "").trim();
  const port = Number(form.get("port") ?? 3306);
  const database = String(form.get("database") ?? "").trim();
  const user = String(form.get("user") ?? "").trim();
  const passwordInput = String(form.get("password") ?? "");
  const charset = String(form.get("charset") ?? "").trim();
  const connLimit = Number(form.get("connectionLimit") ?? (role === "slave" ? 8 : 3));

  if (!isDbTarget(target) || !isNodeRole(role)) {
    return { ok: false, error: "พารามิเตอร์ฐานข้อมูลไม่ถูกต้อง" };
  }
  if (!host || host.length > 191 || /\s/.test(host)) {
    return { ok: false, error: "กรุณากรอก Host / IP ให้ถูกต้อง (ห้ามมีช่องว่าง)" };
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { ok: false, error: "หมายเลข Port ต้องอยู่ระหว่าง 1–65535" };
  }
  if (!dbNamePattern.test(database)) {
    return { ok: false, error: "ชื่อฐานข้อมูลไม่ถูกต้อง" };
  }
  if (!user || user.length > 100) {
    return { ok: false, error: "กรุณากรอกชื่อผู้ใช้ฐานข้อมูล" };
  }
  if (charset && !charsetPattern.test(charset)) {
    return { ok: false, error: "รูปแบบ Charset ไม่ถูกต้อง" };
  }
  if (!Number.isInteger(connLimit) || connLimit < 1 || connLimit > 50) {
    return { ok: false, error: "Connection Limit ต้องอยู่ระหว่าง 1–50" };
  }

  const current = await getResolvedTargetConfig(target, { bypassCache: true });
  if (!passwordInput && !current[role].password) {
    return { ok: false, error: "กรุณากรอกรหัสผ่านฐานข้อมูลสำหรับการตั้งค่าครั้งแรก" };
  }

  const encryptedPassword = passwordInput
    ? encryptDbSecret(passwordInput)
    : undefined;

  const nodeFields =
    role === "slave"
      ? {
          slaveHost: host,
          slavePort: port,
          slaveDatabase: database,
          slaveUser: user,
          ...(encryptedPassword ? { slavePasswordEnc: encryptedPassword } : {}),
          slaveCharset: charset || (target === "hosxp" ? "TIS620_THAI_CI" : "utf8mb4"),
          slaveConnLimit: connLimit,
        }
      : {
          masterHost: host,
          masterPort: port,
          masterDatabase: database,
          masterUser: user,
          ...(encryptedPassword ? { masterPasswordEnc: encryptedPassword } : {}),
          masterCharset: charset || (target === "hosxp" ? "TIS620_THAI_CI" : "utf8mb4"),
          masterConnLimit: connLimit,
        };

  try {
    const prisma = getAuthPrisma();
    await prisma.$transaction(async (tx) => {
      await tx.databaseTargetConfig.upsert({
        where: { target },
        create: {
          target,
          mode: current.mode,
          ...nodeFields,
          updatedById: session.user.id,
          updatedByName: session.user.name,
        },
        update: {
          ...nodeFields,
          updatedById: session.user.id,
          updatedByName: session.user.name,
        },
      });

      await tx.databaseSwitchLog.create({
        data: {
          id: randomUUID(),
          target,
          action: "update_config",
          previousMode: current.mode,
          nextMode: current.mode,
          summary: `อัปเดตการตั้งค่า ${dbTargetLabels[target]} (${role === "slave" ? "Slave" : "Master"}): ${host}:${port}/${database}`,
          reason: encryptedPassword ? "อัปเดตข้อมูลเชื่อมต่อและรหัสผ่าน" : "อัปเดตข้อมูลเชื่อมต่อ",
          actorId: session.user.id,
          actorName: session.user.name,
        },
      });
    });
  } catch (error) {
    if (isMissingTableError(error)) {
      return {
        ok: false,
        error: "ยังไม่ได้สร้างตารางตั้งค่าฐานข้อมูล กรุณารันคำสั่ง pnpm auth:migrate ก่อนใช้งาน",
      };
    }
    return { ok: false, error: "ไม่สามารถบันทึกการตั้งค่าฐานข้อมูลได้ กรุณาลองใหม่" };
  }

  await resetTargetPools(target);
  if (target === "hosxp") {
    revalidateTag("hosxp-kpi", { expire: 0 });
  }
  revalidatePath("/admin/database");

  return {
    ok: true,
    message: `บันทึกการตั้งค่า ${dbTargetLabels[target]} (${role === "slave" ? "Slave" : "Master"}) และรีโหลด Connection Pool เรียบร้อยแล้ว`,
  };
}

export async function switchDatabaseRoutingMode(
  form: FormData,
): Promise<AdminDbActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการสลับฐานข้อมูล" };
  }

  const target = String(form.get("target") ?? "");
  const nextMode = String(form.get("mode") ?? "");
  const reason = String(form.get("reason") ?? "").trim().slice(0, 255);

  if (!isDbTarget(target) || !isDbMode(nextMode)) {
    return { ok: false, error: "เป้าหมายหรือโหมดการเชื่อมต่อไม่ถูกต้อง" };
  }

  const current = await getResolvedTargetConfig(target, { bypassCache: true });

  if (nextMode === "master" && !current.master.configured) {
    return {
      ok: false,
      error: `ยังไม่ได้ตั้งค่าเครื่อง Master ของ ${dbTargetLabels[target]} กรุณากรอกและบันทึกข้อมูล Master ก่อนสลับ`,
    };
  }
  if (nextMode === "slave" && !current.slave.configured) {
    return {
      ok: false,
      error: `ยังไม่ได้ตั้งค่าเครื่อง Slave ของ ${dbTargetLabels[target]} กรุณากรอกและบันทึกข้อมูล Slave ก่อนสลับ`,
    };
  }
  if (nextMode === "auto" && !current.slave.configured && !current.master.configured) {
    return {
      ok: false,
      error: `ยังไม่ได้ตั้งค่าเครื่องฐานข้อมูลของ ${dbTargetLabels[target]}`,
    };
  }

  try {
    const prisma = getAuthPrisma();
    await prisma.$transaction(async (tx) => {
      await tx.databaseTargetConfig.upsert({
        where: { target },
        create: {
          target,
          mode: nextMode,
          updatedById: session.user.id,
          updatedByName: session.user.name,
        },
        update: {
          mode: nextMode,
          updatedById: session.user.id,
          updatedByName: session.user.name,
        },
      });

      await tx.databaseSwitchLog.create({
        data: {
          id: randomUUID(),
          target,
          action: "switch_mode",
          previousMode: current.mode,
          nextMode,
          summary: `สลับโหมด ${dbTargetLabels[target]} จาก ${dbModeMeta[current.mode].shortLabel} → ${dbModeMeta[nextMode].shortLabel}`,
          reason: reason || null,
          actorId: session.user.id,
          actorName: session.user.name,
        },
      });
    });
  } catch (error) {
    if (isMissingTableError(error)) {
      return {
        ok: false,
        error: "ยังไม่ได้สร้างตารางตั้งค่าฐานข้อมูล กรุณารันคำสั่ง pnpm auth:migrate ก่อนใช้งาน",
      };
    }
    return { ok: false, error: "ไม่สามารถสลับโหมดฐานข้อมูลได้ กรุณาลองอีกครั้ง" };
  }

  await resetTargetPools(target);
  if (target === "hosxp") {
    revalidateTag("hosxp-kpi", { expire: 0 });
  }
  revalidatePath("/admin/database");

  return {
    ok: true,
    message: `สลับ ${dbTargetLabels[target]} เป็นโหมด ${dbModeMeta[nextMode].label} เรียบร้อยแล้ว`,
  };
}

export async function resetDatabaseTargetToEnv(
  target: DbTarget,
): Promise<AdminDbActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบ" };
  }
  if (!isDbTarget(target)) {
    return { ok: false, error: "เป้าหมายฐานข้อมูลไม่ถูกต้อง" };
  }

  try {
    const prisma = getAuthPrisma();
    const current = await getResolvedTargetConfig(target, { bypassCache: true });

    await prisma.$transaction(async (tx) => {
      await tx.databaseTargetConfig.deleteMany({ where: { target } });
      await tx.databaseSwitchLog.create({
        data: {
          id: randomUUID(),
          target,
          action: "reset_env",
          previousMode: current.mode,
          nextMode: "slave",
          summary: `คืนค่าการเชื่อมต่อ ${dbTargetLabels[target]} กลับเป็นค่าเริ่มต้นจาก .env`,
          reason: null,
          actorId: session.user.id,
          actorName: session.user.name,
        },
      });
    });
  } catch (error) {
    if (isMissingTableError(error)) {
      return {
        ok: false,
        error: "ยังไม่ได้สร้างตารางตั้งค่าฐานข้อมูล กรุณารันคำสั่ง pnpm auth:migrate",
      };
    }
    return { ok: false, error: "ไม่สามารถคืนค่าเริ่มต้นได้" };
  }

  await resetTargetPools(target);
  if (target === "hosxp") {
    revalidateTag("hosxp-kpi", { expire: 0 });
  }
  revalidatePath("/admin/database");

  return {
    ok: true,
    message: `คืนค่าการเชื่อมต่อ ${dbTargetLabels[target]} กลับเป็นค่าจาก .env เรียบร้อยแล้ว`,
  };
}
