import "server-only";

import { getAuthPrisma } from "@/lib/auth/prisma";
import { getBangkokDate } from "@/lib/dates";
import type { AccessAuditAction, UserRole } from "../../../prisma/generated/enums";
import {
  AUDIT_ACTION_LABELS,
  getAuditResourceLabel,
  type AccessAuditRow,
  type AdminAuditDashboardData,
  type AuditActionBreakdownItem,
  type AuditDailyTrendPoint,
  type AuditTopActorItem,
} from "./types";

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code?: unknown }).code) : "";
  const message =
    "message" in error ? String((error as { message?: unknown }).message) : "";
  return (
    code === "P2021" ||
    code === "P2022" ||
    message.includes("doesn't exist") ||
    message.includes("does not exist")
  );
}

const THAI_MONTHS_SHORT = [
  "ม.ค.",
  "ก.พ.",
  "มี.ค.",
  "เม.ย.",
  "พ.ค.",
  "มิ.ย.",
  "ก.ค.",
  "ส.ค.",
  "ก.ย.",
  "ต.ค.",
  "พ.ย.",
  "ธ.ค.",
];

function formatShortDay(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const day = Number(parts[2]);
  const monthIdx = Number(parts[1]) - 1;
  return `${day} ${THAI_MONTHS_SHORT[monthIdx] ?? parts[1]}`;
}

function buildLast14Days(): string[] {
  const todayStr = getBangkokDate(new Date());
  const base = new Date(`${todayStr}T00:00:00Z`);
  const days: string[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const d = new Date(base.getTime() - offset * 86_400_000);
    days.push(d.toISOString().slice(0, 10));
  }
  return days;
}

export async function getAdminAuditDashboardData(): Promise<AdminAuditDashboardData> {
  const days14 = buildLast14Days();
  const emptyTrend: AuditDailyTrendPoint[] = days14.map((date) => ({
    date,
    label: formatShortDay(date),
    total: 0,
    emrViews: 0,
    homeVisits: 0,
    exportsAndPrints: 0,
  }));

  try {
    const prisma = getAuthPrisma();
    const since30d = new Date(Date.now() - 30 * 86_400_000);

    const [recentRows, statsRows] = await Promise.all([
      prisma.accessAuditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 500,
      }),
      prisma.accessAuditLog.findMany({
        where: { createdAt: { gte: since30d } },
        select: {
          action: true,
          targetHn: true,
          actorId: true,
          actorName: true,
          actorRole: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10_000,
      }),
    ]);

    const trendMap = new Map<string, AuditDailyTrendPoint>(
      emptyTrend.map((point) => [point.date, { ...point }]),
    );
    const actionMap = new Map<AccessAuditAction, number>();
    const actorMap = new Map<
      string,
      {
        actorId: string;
        actorName: string;
        actorRole: UserRole;
        totalEvents: number;
        hns: Set<string>;
      }
    >();
    const uniqueHns = new Set<string>();
    const uniqueStaff = new Set<string>();

    let emrViews30d = 0;
    let exportsAndPrints30d = 0;

    for (const row of statsRows) {
      uniqueStaff.add(row.actorId);
      if (row.targetHn) uniqueHns.add(row.targetHn);

      if (row.action === "emr_view") emrViews30d += 1;
      if (row.action === "export_csv" || row.action === "home_visit_print") {
        exportsAndPrints30d += 1;
      }

      actionMap.set(row.action, (actionMap.get(row.action) ?? 0) + 1);

      const actorBucket = actorMap.get(row.actorId);
      if (actorBucket) {
        actorBucket.totalEvents += 1;
        if (row.targetHn) actorBucket.hns.add(row.targetHn);
      } else {
        actorMap.set(row.actorId, {
          actorId: row.actorId,
          actorName: row.actorName,
          actorRole: row.actorRole,
          totalEvents: 1,
          hns: new Set(row.targetHn ? [row.targetHn] : []),
        });
      }

      const dayKey = getBangkokDate(row.createdAt);
      const dayBucket = trendMap.get(dayKey);
      if (dayBucket) {
        dayBucket.total += 1;
        if (row.action === "emr_view" || row.action === "emr_search") {
          dayBucket.emrViews += 1;
        } else if (row.action === "home_visit_view") {
          dayBucket.homeVisits += 1;
        } else if (
          row.action === "export_csv" ||
          row.action === "home_visit_print"
        ) {
          dayBucket.exportsAndPrints += 1;
        }
      }
    }

    const actionBreakdown: AuditActionBreakdownItem[] = Array.from(
      actionMap.entries(),
    )
      .map(([action, count]) => ({
        action,
        label: AUDIT_ACTION_LABELS[action],
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const topActors: AuditTopActorItem[] = Array.from(actorMap.values())
      .map((item) => ({
        actorId: item.actorId,
        actorName: item.actorName,
        actorRole: item.actorRole,
        totalEvents: item.totalEvents,
        uniqueHns: item.hns.size,
      }))
      .sort((a, b) => b.totalEvents - a.totalEvents)
      .slice(0, 6);

    const rows: AccessAuditRow[] = recentRows.map((row) => ({
      id: row.id,
      action: row.action,
      actionLabel: AUDIT_ACTION_LABELS[row.action],
      resource: row.resource,
      resourceLabel: getAuditResourceLabel(row.resource),
      targetHn: row.targetHn,
      targetLabel: row.targetLabel,
      detail: row.detail,
      actorId: row.actorId,
      actorName: row.actorName,
      actorRole: row.actorRole,
      ipAddress: row.ipAddress,
      userAgent: row.userAgent,
      createdAt: row.createdAt.toISOString(),
    }));

    return {
      storageReady: true,
      totalEvents30d: statsRows.length,
      emrViews30d,
      uniqueHns30d: uniqueHns.size,
      exportsAndPrints30d,
      activeStaff30d: uniqueStaff.size,
      dailyTrend: Array.from(trendMap.values()),
      actionBreakdown,
      topActors,
      rows,
    };
  } catch (error) {
    if (isMissingTableError(error)) {
      return {
        storageReady: false,
        totalEvents30d: 0,
        emrViews30d: 0,
        uniqueHns30d: 0,
        exportsAndPrints30d: 0,
        activeStaff30d: 0,
        dailyTrend: emptyTrend,
        actionBreakdown: [],
        topActors: [],
        rows: [],
      };
    }
    throw error;
  }
}
