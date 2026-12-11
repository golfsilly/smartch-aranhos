"use server";

import { isDate } from "@/features/palliative/lib/search-dates";
import { logDataAccess } from "@/lib/audit/access-log";
import { requireSession } from "@/lib/auth/session";
import { getEclaimGapData } from "./queries";
import type { EclaimGapData, EclaimGapFilters } from "./types";

export type EclaimGapActionResponse =
  | { status: "success"; data: EclaimGapData }
  | { status: "error"; message: string };

export async function searchEclaimGap(
  formData: FormData,
): Promise<EclaimGapActionResponse> {
  const session = await requireSession();

  const startDate = String(formData.get("startDate") ?? "").trim();
  const endDate = String(formData.get("endDate") ?? "").trim();
  const healthCenterId = String(formData.get("healthCenterId") ?? "all").trim();
  const rawStatus = String(formData.get("status") ?? "all").trim();

  if (!isDate(startDate) || !isDate(endDate) || startDate > endDate) {
    return { status: "error", message: "กรุณาเลือกช่วงวันที่รับบริการให้ถูกต้อง" };
  }

  if (
    healthCenterId.length > 32 ||
    (rawStatus !== "all" && rawStatus !== "alive" && rawStatus !== "deceased")
  ) {
    return { status: "error", message: "เงื่อนไขการค้นหาไม่ถูกต้อง" };
  }

  const filters: EclaimGapFilters = {
    startDate,
    endDate,
    healthCenterId: healthCenterId || "all",
    status: rawStatus,
  };

  try {
    const data = await getEclaimGapData(filters);
    void logDataAccess({
      action: "eclaim_gap_view",
      resource: "eclaim-gap",
      detail: `วิเคราะห์ E-Claim Gap (${startDate} ถึง ${endDate} · พบตกหล่น ${data.gapPatients}/${data.totalServedPatients} ราย)`,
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
      message: "ไม่สามารถดึงข้อมูลเทียบ HOSxP และ RCM ได้ กรุณาลองใหม่อีกครั้ง",
    };
  }
}
