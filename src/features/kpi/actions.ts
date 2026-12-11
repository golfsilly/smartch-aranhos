"use server";

import { isDate } from "@/features/palliative/lib/search-dates";
import { requireSession } from "@/lib/auth/session";
import { revalidateTag } from "next/cache";
import { getKpiDashboardData } from "./queries";
import type { KpiDashboardData, KpiFilters } from "./types";

export type KpiActionResponse =
  | { status: "success"; data: KpiDashboardData }
  | { status: "error"; message: string };

export async function loadKpiDashboard(
  form: FormData,
): Promise<KpiActionResponse> {
  await requireSession();

  const startDate = String(form.get("startDate") ?? "");
  const endDate = String(form.get("endDate") ?? "");
  const healthCenterId = String(form.get("healthCenterId") ?? "all").trim();
  const forceRefresh = form.get("forceRefresh") === "1";

  if (!isDate(startDate) || !isDate(endDate) || startDate > endDate) {
    return { status: "error", message: "กรุณาเลือกช่วงวันที่ให้ถูกต้อง" };
  }
  if (healthCenterId.length > 32) {
    return { status: "error", message: "กรุณาตรวจสอบเงื่อนไขหน่วยบริการ" };
  }

  if (forceRefresh) {
    revalidateTag("hosxp-kpi", { expire: 0 });
  }

  const filters: KpiFilters = {
    startDate,
    endDate,
    healthCenterId: healthCenterId || "all",
  };

  try {
    const data = await getKpiDashboardData(filters);
    return { status: "success", data };
  } catch {
    return {
      status: "error",
      message:
        "ไม่สามารถคำนวณข้อมูล KPI จาก HOSxP ได้ กรุณาลองใหม่หรือติดต่อผู้ดูแลระบบ",
    };
  }
}
