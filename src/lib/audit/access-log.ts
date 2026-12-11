import "server-only";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { getAuthPrisma } from "@/lib/auth/prisma";
import { getOptionalSession } from "@/lib/auth/session";
import type { AccessAuditAction, UserRole } from "../../../prisma/generated/enums";

export type AuditActor = {
  id: string;
  name: string;
  role?: string | null;
};

export type DataAccessLogInput = {
  action: AccessAuditAction;
  resource: string;
  targetHn?: string | null;
  targetLabel?: string | null;
  detail?: string | null;
  actor?: AuditActor | null;
};

const VALID_ROLES = new Set<UserRole>(["admin", "doctor", "nurse", "user"]);

function normalizeRole(role: string | null | undefined): UserRole {
  if (role && VALID_ROLES.has(role as UserRole)) {
    return role as UserRole;
  }
  return "user";
}

function truncate(value: string | null | undefined, max: number): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.length > max ? `${trimmed.slice(0, max - 1)}…` : trimmed;
}

async function extractRequestMeta(): Promise<{
  ipAddress: string | null;
  userAgent: string | null;
}> {
  try {
    const reqHeaders = await headers();
    const forwarded = reqHeaders.get("x-forwarded-for");
    const ipRaw =
      forwarded?.split(",")[0]?.trim() ||
      reqHeaders.get("cf-connecting-ip")?.trim() ||
      reqHeaders.get("x-real-ip")?.trim() ||
      null;
    const uaRaw = reqHeaders.get("user-agent")?.trim() || null;

    return {
      ipAddress: truncate(ipRaw, 64),
      userAgent: truncate(uaRaw, 255),
    };
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

/**
 * Records a PDPA / HA compliant data access event in the separate Auth DB (`DATABASE_URL`).
 * Never writes to HOSxP or RCM. Never throws into caller flows even if migration hasn't run yet.
 */
export async function logDataAccess(input: DataAccessLogInput): Promise<void> {
  try {
    let actor = input.actor ?? null;
    if (!actor) {
      const session = await getOptionalSession();
      if (!session?.user) return;
      actor = {
        id: session.user.id,
        name: session.user.name || session.user.email || "บุคลากร",
        role: session.user.role,
      };
    }

    const { ipAddress, userAgent } = await extractRequestMeta();
    const prisma = getAuthPrisma();

    await prisma.accessAuditLog.create({
      data: {
        id: randomUUID(),
        action: input.action,
        resource: truncate(input.resource, 80) ?? "workspace",
        targetHn: truncate(input.targetHn, 32),
        targetLabel: truncate(input.targetLabel, 191),
        detail: truncate(input.detail, 500),
        actorId: truncate(actor.id, 64) ?? "unknown",
        actorName: truncate(actor.name, 191) ?? "บุคลากร",
        actorRole: normalizeRole(actor.role),
        ipAddress,
        userAgent,
      },
    });
  } catch {
    // Non-fatal: audit logging must never break clinical workflows
  }
}
