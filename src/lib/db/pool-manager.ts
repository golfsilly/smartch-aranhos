import "server-only";

import { createHash } from "node:crypto";
import {
  createConnection,
  createPool,
  type Pool,
  type PoolConnection,
  type RowDataPacket,
} from "mysql2/promise";
import type { DbRoutingMode, DbTarget } from "../../../prisma/generated/enums";
import {
  getResolvedTargetConfig,
  invalidateTargetConfigCache,
  type DbNodeRole,
  type ResolvedNodeConfig,
} from "./connection-store";
import {
  createReadOnlyConnection,
  enforceMySqlReadOnlySession,
} from "./read-only-guard";

type ManagedPoolEntry = {
  fingerprint: string;
  pool: Pool;
};

export type TargetRuntimeStatus = {
  target: DbTarget;
  mode: DbRoutingMode;
  activeRole: DbNodeRole;
  failoverActive: boolean;
  circuitOpenUntil: string | null;
  lastError: string | null;
};

export type NodeProbeResult = {
  ok: boolean;
  latencyMs: number | null;
  serverVersion: string | null;
  latestActivity: string | null;
  replicaLagSeconds: number | null;
  recordCount: number | null;
  error: string | null;
};

type CircuitState = {
  openUntil: number;
  lastUsedRole: DbNodeRole;
  lastError: string | null;
};

const CIRCUIT_COOLDOWN_MS = 60_000;

const globalPools = globalThis as typeof globalThis & {
  smartchManagedPools?: Map<string, ManagedPoolEntry>;
  smartchCircuitState?: Map<DbTarget, CircuitState>;
};

function getPoolMap() {
  return (globalPools.smartchManagedPools ??= new Map<string, ManagedPoolEntry>());
}

function getCircuitMap() {
  return (globalPools.smartchCircuitState ??= new Map<DbTarget, CircuitState>());
}

function computeFingerprint(node: ResolvedNodeConfig): string {
  return createHash("sha256")
    .update(
      [
        node.host,
        node.port,
        node.database,
        node.user,
        node.password,
        node.charset,
        node.connectionLimit,
      ].join("|"),
    )
    .digest("hex");
}

function getOrCreatePool(
  target: DbTarget,
  role: DbNodeRole,
  node: ResolvedNodeConfig,
): Pool {
  if (!node.configured) {
    throw new Error(`${target.toUpperCase()} (${role}) database is not configured.`);
  }

  const key = `${target}:${role}`;
  const fingerprint = computeFingerprint(node);
  const pools = getPoolMap();
  const existing = pools.get(key);

  if (existing && existing.fingerprint === fingerprint) {
    return existing.pool;
  }

  if (existing) {
    void existing.pool.end().catch(() => {});
  }

  const pool = createPool({
    host: node.host,
    port: node.port,
    database: node.database,
    user: node.user,
    password: node.password,
    charset: node.charset,
    dateStrings: true,
    multipleStatements: false,
    connectionLimit: node.connectionLimit,
    queueLimit: 20,
    connectTimeout: role === "slave" ? 5_000 : 8_000,
  });

  pools.set(key, { fingerprint, pool });
  return pool;
}

export async function resetTargetPools(target: DbTarget) {
  invalidateTargetConfigCache(target);
  getCircuitMap().delete(target);

  const pools = getPoolMap();
  const keys = [`${target}:slave`, `${target}:master`];
  await Promise.all(
    keys.map(async (key) => {
      const entry = pools.get(key);
      if (entry) {
        pools.delete(key);
        await entry.pool.end().catch(() => {});
      }
    }),
  );
}

async function executeReadOnNode<T>(
  target: DbTarget,
  role: DbNodeRole,
  node: ResolvedNodeConfig,
  query: (connection: PoolConnection) => Promise<T>,
  operation?: string,
): Promise<T> {
  const pool = getOrCreatePool(target, role, node);
  const startedAt = performance.now();
  let connection: PoolConnection | undefined;
  let acquiredAt: number | undefined;
  let queryStartedAt: number | undefined;
  let queryFinishedAt: number | undefined;

  try {
    connection = await pool.getConnection();
    acquiredAt = performance.now();
    await enforceMySqlReadOnlySession(connection);
    const readOnlyConnection = createReadOnlyConnection(connection);
    queryStartedAt = performance.now();
    const result = await query(readOnlyConnection);
    queryFinishedAt = performance.now();
    await connection.rollback();
    connection.release();
    return result;
  } catch (error) {
    connection?.destroy();
    throw error;
  } finally {
    const finishedAt = performance.now();
    const totalMs = finishedAt - startedAt;
    if (operation && totalMs >= 750) {
      console.warn(`[${target.toUpperCase()}:${role}] Slow read`, {
        operation,
        acquireMs: Math.round((acquiredAt ?? finishedAt) - startedAt),
        queryMs:
          queryStartedAt === undefined
            ? null
            : Math.round((queryFinishedAt ?? finishedAt) - queryStartedAt),
        totalMs: Math.round(totalMs),
      });
    }
  }
}

function sanitizeDbError(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    const code = String((error as { code?: unknown }).code ?? "");
    if (code === "ECONNREFUSED") return "การเชื่อมต่อถูกปฏิเสธ (ECONNREFUSED)";
    if (code === "ETIMEDOUT" || code === "PROTOCOL_CONNECTION_LOST") {
      return "เชื่อมต่อหมดเวลา (ETIMEDOUT)";
    }
    if (code === "ER_ACCESS_DENIED_ERROR") {
      return "ชื่อผู้ใช้หรือรหัสผ่านฐานข้อมูลไม่ถูกต้อง";
    }
    if (code === "ER_BAD_DB_ERROR") {
      return "ไม่พบชื่อฐานข้อมูลที่ระบุ";
    }
    if (code === "ENOTFOUND") {
      return "ไม่พบโฮสต์ปลายทาง (ENOTFOUND)";
    }
    if (code) return `เกิดข้อผิดพลาดฐานข้อมูล (${code})`;
  }
  return "ไม่สามารถเชื่อมต่อฐานข้อมูลได้";
}

export async function executeTargetRead<T>(
  target: DbTarget,
  query: (connection: PoolConnection) => Promise<T>,
  operation?: string,
): Promise<{ result: T; role: DbNodeRole; mode: DbRoutingMode; failoverActive: boolean }> {
  const config = await getResolvedTargetConfig(target);
  const circuits = getCircuitMap();
  const state = circuits.get(target);
  const now = Date.now();

  if (config.mode === "master") {
    const result = await executeReadOnNode(
      target,
      "master",
      config.master,
      query,
      operation,
    );
    circuits.set(target, { openUntil: 0, lastUsedRole: "master", lastError: null });
    return { result, role: "master", mode: config.mode, failoverActive: false };
  }

  if (config.mode === "slave") {
    const result = await executeReadOnNode(
      target,
      "slave",
      config.slave,
      query,
      operation,
    );
    circuits.set(target, { openUntil: 0, lastUsedRole: "slave", lastError: null });
    return { result, role: "slave", mode: config.mode, failoverActive: false };
  }

  // mode === "auto" (Slave-first with Master failover + 60s circuit breaker)
  const slaveCircuitOpen = Boolean(state && state.openUntil > now);

  if (slaveCircuitOpen && config.master.configured) {
    const result = await executeReadOnNode(
      target,
      "master",
      config.master,
      query,
      operation,
    );
    return { result, role: "master", mode: config.mode, failoverActive: true };
  }

  if (config.slave.configured) {
    try {
      const result = await executeReadOnNode(
        target,
        "slave",
        config.slave,
        query,
        operation,
      );
      circuits.set(target, { openUntil: 0, lastUsedRole: "slave", lastError: null });
      return { result, role: "slave", mode: config.mode, failoverActive: false };
    } catch (slaveError) {
      const errorText = sanitizeDbError(slaveError);
      if (!config.master.configured) {
        circuits.set(target, {
          openUntil: 0,
          lastUsedRole: "slave",
          lastError: errorText,
        });
        throw slaveError;
      }

      circuits.set(target, {
        openUntil: now + CIRCUIT_COOLDOWN_MS,
        lastUsedRole: "master",
        lastError: errorText,
      });

      const result = await executeReadOnNode(
        target,
        "master",
        config.master,
        query,
        operation,
      );
      return { result, role: "master", mode: config.mode, failoverActive: true };
    }
  }

  // If Slave is not configured yet in auto mode, fall back directly to Master
  const result = await executeReadOnNode(
    target,
    "master",
    config.master,
    query,
    operation,
  );
  circuits.set(target, { openUntil: 0, lastUsedRole: "master", lastError: null });
  return { result, role: "master", mode: config.mode, failoverActive: true };
}

export async function getTargetRuntimeStatus(
  target: DbTarget,
): Promise<TargetRuntimeStatus> {
  const config = await getResolvedTargetConfig(target);
  const state = getCircuitMap().get(target);
  const now = Date.now();
  const failoverActive =
    config.mode === "auto" &&
    Boolean(state && state.openUntil > now && config.master.configured);

  const activeRole: DbNodeRole =
    config.mode === "master"
      ? "master"
      : failoverActive
        ? "master"
        : config.mode === "auto" && !config.slave.configured && config.master.configured
          ? "master"
          : "slave";

  return {
    target,
    mode: config.mode,
    activeRole,
    failoverActive,
    circuitOpenUntil:
      failoverActive && state ? new Date(state.openUntil).toISOString() : null,
    lastError: state?.lastError ?? null,
  };
}

export async function probeNodeHealth(
  target: DbTarget,
  role: DbNodeRole,
  node: ResolvedNodeConfig,
): Promise<NodeProbeResult> {
  if (!node.configured) {
    return {
      ok: false,
      latencyMs: null,
      serverVersion: null,
      latestActivity: null,
      replicaLagSeconds: null,
      recordCount: null,
      error: "ยังไม่ได้ตั้งค่าการเชื่อมต่อสำหรับโหนดนี้",
    };
  }

  const startedAt = performance.now();
  let conn: Awaited<ReturnType<typeof createConnection>> | undefined;

  try {
    conn = await createConnection({
      host: node.host,
      port: node.port,
      database: node.database,
      user: node.user,
      password: node.password,
      charset: node.charset,
      dateStrings: true,
      multipleStatements: false,
      connectTimeout: 5_000,
    });

    await enforceMySqlReadOnlySession(conn);
    const [[verRow]] = await conn.query<(RowDataPacket & { version: string })[]>(
      "SELECT VERSION() AS version",
    );
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));

    let latestActivity: string | null = null;
    let replicaLagSeconds: number | null = null;
    let recordCount: number | null = null;

    if (target === "hosxp") {
      try {
        const [[visitRow]] = await conn.query<
          (RowDataPacket & { latestVisit: string | null })[]
        >(
          `SELECT MAX(CONCAT(vstdate, ' ', vsttime)) AS latestVisit
           FROM ovst
           WHERE vstdate >= CURDATE() - INTERVAL 7 DAY`,
        );
        latestActivity = visitRow?.latestVisit ?? null;
      } catch {
        // Optional metadata
      }

      if (role === "slave") {
        try {
          const [statusRows] = await conn.query<
            (RowDataPacket & { Seconds_Behind_Master?: number | null })[]
          >("SHOW SLAVE STATUS");
          const rawLag = statusRows[0]?.Seconds_Behind_Master;
          if (typeof rawLag === "number" && Number.isFinite(rawLag)) {
            replicaLagSeconds = rawLag;
          }
        } catch {
          // User may not have REPLICATION CLIENT privilege; ignore silently
        }
      }
    } else if (target === "rcm") {
      try {
        const [[countRow]] = await conn.query<
          (RowDataPacket & { total: number | string })[]
        >("SELECT COUNT(*) AS total FROM repeclaim WHERE PallativeCare > 0");
        recordCount = Number(countRow?.total ?? 0);
      } catch {
        // Table may differ or be empty; SELECT VERSION already verified connectivity
      }
    }

    await conn.rollback();
    await conn.end();

    return {
      ok: true,
      latencyMs,
      serverVersion: verRow?.version ?? null,
      latestActivity,
      replicaLagSeconds,
      recordCount,
      error: null,
    };
  } catch (error) {
    conn?.destroy();
    return {
      ok: false,
      latencyMs: null,
      serverVersion: null,
      latestActivity: null,
      replicaLagSeconds: null,
      recordCount: null,
      error: sanitizeDbError(error),
    };
  }
}
