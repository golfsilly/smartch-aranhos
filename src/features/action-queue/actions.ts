"use server";

import { logDataAccess } from "@/lib/audit/access-log";
import { requireSession } from "@/lib/auth/session";
import { z } from "zod";
import { getMissedAppointments, getOverdueHomeVisits } from "./queries";
import type {
  MissedAppointmentData,
  OverdueHomeVisitData,
} from "./types";

const overdueSchema = z.object({
  registry: z.enum([
    "palliative",
    "cancer",
    "stroke",
    "psychiatry",
    "ckd",
    "copd",
    "ami_acs",
  ]),
  overdueDays: z.union([z.literal(30), z.literal(60), z.literal(90)]),
  lookbackDays: z.union([z.literal(180), z.literal(365)]),
  healthCenterId: z.string().trim().max(32),
});

const oappSchema = z.object({
  lookbackDays: z.union([
    z.literal(7),
    z.literal(14),
    z.literal(30),
    z.literal(60),
  ]),
  scope: z.enum(["registries", "all"]),
  healthCenterId: z.string().trim().max(32),
});

export type OverdueActionResponse =
  | { status: "success"; data: OverdueHomeVisitData }
  | { status: "error"; message: string };

export type MissedAppActionResponse =
  | { status: "success"; data: MissedAppointmentData }
  | { status: "error"; message: string };

export async function queryOverdueHomeVisitsAction(
  input: z.infer<typeof overdueSchema>,
): Promise<OverdueActionResponse> {
  const session = await requireSession();
  const parsed = overdueSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: "เงื่อนไขค้นหาผู้ป่วยขาดเยี่ยมไม่ถูกต้อง" };
  }

  try {
    const data = await getOverdueHomeVisits({
      ...parsed.data,
      healthCenterId: parsed.data.healthCenterId || "all",
    });
    void logDataAccess({
      action: "action_queue_view",
      resource: "action-queue",
      detail: `ตรวจคิวขาดเยี่ยมบ้าน (${parsed.data.registry} · เกิน ${parsed.data.overdueDays} วัน · พบ ${data.totalOverdue} ราย)`,
      actor: {
        id: session.user.id,
        name: session.user.name || session.user.email,
        role: session.user.role,
      },
    });
    return { status: "success", data };
  } catch {
    return {
      status: "error",
      message: "ไม่สามารถอ่านข้อมูลคิวขาดเยี่ยมบ้านจาก HOSxP ได้",
    };
  }
}

export async function queryMissedAppointmentsAction(
  input: z.infer<typeof oappSchema>,
): Promise<MissedAppActionResponse> {
  const session = await requireSession();
  const parsed = oappSchema.safeParse(input);
  if (!parsed.success) {
    return { status: "error", message: "เงื่อนไขค้นหาผู้ป่วยขาดนัดไม่ถูกต้อง" };
  }

  try {
    const data = await getMissedAppointments({
      ...parsed.data,
      healthCenterId: parsed.data.healthCenterId || "all",
    });
    void logDataAccess({
      action: "action_queue_view",
      resource: "action-queue",
      detail: `ตรวจคิวขาดนัด oapp (ย้อนหลัง ${parsed.data.lookbackDays} วัน · ขอบเขต ${parsed.data.scope} · พบ ${data.totalDefaulters} ราย)`,
      actor: {
        id: session.user.id,
        name: session.user.name || session.user.email,
        role: session.user.role,
      },
    });
    return { status: "success", data };
  } catch {
    return {
      status: "error",
      message: "ไม่สามารถอ่านข้อมูลนัดหมาย (oapp) จาก HOSxP ได้",
    };
  }
}
