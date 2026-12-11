import "server-only";

import { env } from "@/env";
import { getAuthPrisma } from "@/lib/auth/prisma";
import type { DbRoutingMode, DbTarget } from "../../../prisma/generated/enums";
import { decryptDbSecret } from "./secret-cipher";

export type DbNodeRole = "slave" | "master";

export type ResolvedNodeConfig = {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  charset: string;
  connectionLimit: number;
  source: "database" | "env" | "unconfigured";
  configured: boolean;
};

export type ResolvedTargetConfig = {
  target: DbTarget;
  mode: DbRoutingMode;
  slave: ResolvedNodeConfig;
  master: ResolvedNodeConfig;
  updatedByName: string | null;
  updatedAt: string | null;
  storageReady: boolean;
};

type CachedEntry = {
  value: ResolvedTargetConfig;
  expiresAt: number;
};

const CACHE_TTL_MS = 5_000;
const globalStore = globalThis as typeof globalThis & {
  dbTargetConfigCache?: Map<DbTarget, CachedEntry>;
};

function getCache() {
  return (globalStore.dbTargetConfigCache ??= new Map<DbTarget, CachedEntry>());
}

export function invalidateTargetConfigCache(target?: DbTarget) {
  const cache = getCache();
  if (target) cache.delete(target);
  else cache.clear();
}

function parsePort(value: string | number | null | undefined, fallback = 3306): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 65535 ? parsed : fallback;
}

function parseConnLimit(
  value: string | number | null | undefined,
  fallback: number,
): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 50 ? parsed : fallback;
}

function defaultNodeFromEnv(target: DbTarget, role: DbNodeRole): ResolvedNodeConfig {
  const isSlave = role === "slave";
  const defaultLimit = isSlave ? 8 : 3;

  if (target === "hosxp") {
    const host = isSlave
      ? (env.HOSXP_SLAVE_HOST ?? env.HOSXP_DB_HOST ?? "")
      : (env.HOSXP_MASTER_HOST ?? "");
    const port = isSlave
      ? parsePort(env.HOSXP_SLAVE_PORT ?? env.HOSXP_DB_PORT, 3306)
      : parsePort(env.HOSXP_MASTER_PORT, 3306);
    const database = isSlave
      ? (env.HOSXP_SLAVE_NAME ?? env.HOSXP_DB_NAME ?? "hos")
      : (env.HOSXP_MASTER_NAME ?? "hos");
    const user = isSlave
      ? (env.HOSXP_SLAVE_USER ?? env.HOSXP_DB_USER ?? "")
      : (env.HOSXP_MASTER_USER ?? "");
    const password = isSlave
      ? (env.HOSXP_SLAVE_PASSWORD ?? env.HOSXP_DB_PASSWORD ?? "")
      : (env.HOSXP_MASTER_PASSWORD ?? "");
    const charset =
      (isSlave ? env.HOSXP_SLAVE_CHARSET : env.HOSXP_MASTER_CHARSET) ??
      env.HOSXP_DB_CHARSET ??
      "TIS620_THAI_CI";
    const connectionLimit = parseConnLimit(
      isSlave ? env.HOSXP_SLAVE_CONN_LIMIT : env.HOSXP_MASTER_CONN_LIMIT,
      defaultLimit,
    );
    const configured = Boolean(host && user && password && database);
    return {
      host,
      port,
      database,
      user,
      password,
      charset,
      connectionLimit,
      source: configured ? "env" : "unconfigured",
      configured,
    };
  }

  // target === "rcm"
  const explicitHost = isSlave
    ? (env.RCM_SLAVE_HOST ?? env.RCM_DB_HOST ?? "")
    : (env.RCM_MASTER_HOST ?? "");
  const fallbackHosxpHost = isSlave
    ? (env.HOSXP_SLAVE_HOST ?? env.HOSXP_DB_HOST ?? "")
    : "";
  const host = explicitHost || fallbackHosxpHost;

  const port = isSlave
    ? parsePort(
        env.RCM_SLAVE_PORT ??
          env.RCM_DB_PORT ??
          env.HOSXP_SLAVE_PORT ??
          env.HOSXP_DB_PORT,
        3306,
      )
    : parsePort(env.RCM_MASTER_PORT, 3306);
  const database =
    (isSlave ? env.RCM_SLAVE_NAME : env.RCM_MASTER_NAME) ??
    env.RCM_DB_NAME ??
    "rcmdb";
  const user = isSlave
    ? (env.RCM_SLAVE_USER ??
        env.RCM_DB_USER ??
        env.HOSXP_SLAVE_USER ??
        env.HOSXP_DB_USER ??
        "")
    : (env.RCM_MASTER_USER ?? "");
  const password = isSlave
    ? (env.RCM_SLAVE_PASSWORD ??
        (env.RCM_DB_HOST
          ? (env.RCM_DB_PASSWORD ?? "")
          : (env.RCM_DB_PASSWORD ??
              env.HOSXP_SLAVE_PASSWORD ??
              env.HOSXP_DB_PASSWORD ??
              "")))
    : (env.RCM_MASTER_PASSWORD ?? "");
  const charset =
    (isSlave ? env.RCM_SLAVE_CHARSET : env.RCM_MASTER_CHARSET) ??
    env.RCM_DB_CHARSET ??
    "utf8mb4";
  const connectionLimit = parseConnLimit(
    isSlave ? env.RCM_SLAVE_CONN_LIMIT : env.RCM_MASTER_CONN_LIMIT,
    defaultLimit,
  );
  const configured = Boolean(host && user && password && database);

  return {
    host,
    port,
    database,
    user,
    password,
    charset,
    connectionLimit,
    source: configured ? "env" : "unconfigured",
    configured,
  };
}

function mergeNodeConfig(
  envDefault: ResolvedNodeConfig,
  override: {
    host?: string | null;
    port?: number | null;
    database?: string | null;
    user?: string | null;
    passwordEnc?: string | null;
    charset?: string | null;
    connLimit?: number | null;
  },
): ResolvedNodeConfig {
  const hasDbOverride = Boolean(
    override.host?.trim() ||
      override.user?.trim() ||
      override.database?.trim() ||
      override.passwordEnc,
  );

  const decryptedPassword = decryptDbSecret(override.passwordEnc);
  const host = override.host?.trim() || envDefault.host;
  const port = override.port ? parsePort(override.port, envDefault.port) : envDefault.port;
  const database = override.database?.trim() || envDefault.database;
  const user = override.user?.trim() || envDefault.user;
  const password = decryptedPassword ?? envDefault.password;
  const charset = override.charset?.trim() || envDefault.charset;
  const connectionLimit = override.connLimit
    ? parseConnLimit(override.connLimit, envDefault.connectionLimit)
    : envDefault.connectionLimit;

  const configured = Boolean(host && user && password && database);
  const source: ResolvedNodeConfig["source"] = hasDbOverride
    ? "database"
    : configured
      ? "env"
      : "unconfigured";

  return {
    host,
    port,
    database,
    user,
    password,
    charset,
    connectionLimit,
    source,
    configured,
  };
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: unknown }).code;
  return code === "P2021" || code === "P2022";
}

export async function getResolvedTargetConfig(
  target: DbTarget,
  options?: { bypassCache?: boolean },
): Promise<ResolvedTargetConfig> {
  const cache = getCache();
  const now = Date.now();
  if (!options?.bypassCache) {
    const cached = cache.get(target);
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }
  }

  const envSlave = defaultNodeFromEnv(target, "slave");
  const envMaster = defaultNodeFromEnv(target, "master");

  let storageReady = true;
  let record: Awaited<
    ReturnType<ReturnType<typeof getAuthPrisma>["databaseTargetConfig"]["findUnique"]>
  > = null;

  try {
    const prisma = getAuthPrisma();
    record = await prisma.databaseTargetConfig.findUnique({
      where: { target },
    });
  } catch (error) {
    if (isMissingTableError(error)) {
      storageReady = false;
    } else {
      console.warn(`[DB Config] Falling back to env defaults for ${target}`, error);
    }
  }

  const resolved: ResolvedTargetConfig = {
    target,
    mode: record?.mode ?? "slave",
    slave: record
      ? mergeNodeConfig(envSlave, {
          host: record.slaveHost,
          port: record.slavePort,
          database: record.slaveDatabase,
          user: record.slaveUser,
          passwordEnc: record.slavePasswordEnc,
          charset: record.slaveCharset,
          connLimit: record.slaveConnLimit,
        })
      : envSlave,
    master: record
      ? mergeNodeConfig(envMaster, {
          host: record.masterHost,
          port: record.masterPort,
          database: record.masterDatabase,
          user: record.masterUser,
          passwordEnc: record.masterPasswordEnc,
          charset: record.masterCharset,
          connLimit: record.masterConnLimit,
        })
      : envMaster,
    updatedByName: record?.updatedByName ?? null,
    updatedAt: record?.updatedAt ? record.updatedAt.toISOString() : null,
    storageReady,
  };

  cache.set(target, { value: resolved, expiresAt: now + CACHE_TTL_MS });
  return resolved;
}
