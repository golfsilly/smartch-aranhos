"use server";

import { isDate } from "@/features/palliative/lib/search-dates";
import { requireSession } from "@/lib/auth/session";
import { getCtScanReport } from "./queries";
import type {
  CtPttypeGroup,
  CtScanFilters,
  CtScanReportData,
} from "./types";

export type CtScanSearchResult = {
  status: "success";
  filters: CtScanFilters;
  data: CtScanReportData;
};

export type CtScanSearchResponse =
  | CtScanSearchResult
  | { status: "error"; message: string };

const validGroups = new Set<CtPttypeGroup>([
  "all",
  "ucs",
  "ofc_lgo",
  "sss",
  "other",
]);

export async function searchCtScan(
  form: FormData,
): Promise<CtScanSearchResponse> {
  await requireSession();

  const startDate = String(form.get("startDate") ?? "");
  const endDate = String(form.get("endDate") ?? "");
  const pttypeGroup = String(form.get("pttypeGroup") ?? "all") as CtPttypeGroup;
  const term = String(form.get("term") ?? "")
    .trim()
    .replace(/\s+/gu, " ");

  if (!isDate(startDate) || !isDate(endDate) || startDate > endDate) {
    return { status: "error", message: "กรุณาเลือกช่วงวันที่ให้ถูกต้อง" };
  }
  if (!validGroups.has(pttypeGroup) || term.length > 100) {
    return { status: "error", message: "กรุณาตรวจสอบเงื่อนไขการค้นหา" };
  }

  const filters: CtScanFilters = { startDate, endDate, pttypeGroup, term };

  try {
    const data = await getCtScanReport(filters);
    return { status: "success", filters, data };
  } catch {
    return {
      status: "error",
      message:
        "อ่านข้อมูลรายงาน CT Scan จาก HOSxP ไม่สำเร็จ กรุณาลองใหม่หรือติดต่อผู้ดูแลระบบ",
    };
  }
}
