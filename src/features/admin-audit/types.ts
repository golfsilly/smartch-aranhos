import type {
  AccessAuditAction,
  UserRole,
} from "../../../prisma/generated/enums";

export type AccessAuditRow = {
  id: string;
  action: AccessAuditAction;
  actionLabel: string;
  resource: string;
  resourceLabel: string;
  targetHn: string | null;
  targetLabel: string | null;
  detail: string | null;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

export type AuditDailyTrendPoint = {
  date: string;
  label: string;
  total: number;
  emrViews: number;
  homeVisits: number;
  exportsAndPrints: number;
};

export type AuditActionBreakdownItem = {
  action: AccessAuditAction;
  label: string;
  count: number;
};

export type AuditTopActorItem = {
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  totalEvents: number;
  uniqueHns: number;
};

export type AdminAuditDashboardData = {
  storageReady: boolean;
  totalEvents30d: number;
  emrViews30d: number;
  uniqueHns30d: number;
  exportsAndPrints30d: number;
  activeStaff30d: number;
  dailyTrend: AuditDailyTrendPoint[];
  actionBreakdown: AuditActionBreakdownItem[];
  topActors: AuditTopActorItem[];
  rows: AccessAuditRow[];
};

export const AUDIT_ACTION_LABELS: Record<AccessAuditAction, string> = {
  emr_view: "เปิดดูเวชระเบียน EMR",
  emr_search: "ค้นหาผู้ป่วย EMR",
  home_visit_view: "ดูประวัติเยี่ยมบ้าน",
  home_visit_print: "พิมพ์ใบส่งต่อเยี่ยมบ้าน",
  export_csv: "ส่งออกไฟล์ CSV",
  eclaim_gap_view: "ตรวจเคสตกหล่น E-Claim",
  action_queue_view: "ดูคิวติดตามผู้ป่วย",
};

export const AUDIT_RESOURCE_LABELS: Record<string, string> = {
  "patient-emr": "เวชระเบียน (EMR)",
  "home-visit-sheet": "ใบส่งต่อเยี่ยมบ้าน",
  palliative: "Palliative Care",
  "palliative-eclaim": "E-Claim (ได้รับเงินแล้ว)",
  "eclaim-gap": "E-Claim Gap Analysis",
  "action-queue": "คิวติดตามขาดเยี่ยม/ขาดนัด",
  cancer: "Cancer Care",
  stroke: "Stroke Care",
  ami: "AMI Care",
  acs: "ACS / Heart",
  copd: "COPD Care",
  ckd: "CKD Care",
  psychiatry: "Psychiatry",
  living: "Palliative (ยังมีชีวิต)",
  deceased: "Palliative (เสียชีวิต)",
  "ct-scan": "รายงาน CT Scan",
  kpi: "รายงาน KPI",
  "admin-audit": "Audit Log (PDPA/HA)",
};

export function getAuditResourceLabel(resource: string): string {
  return AUDIT_RESOURCE_LABELS[resource] ?? resource;
}
