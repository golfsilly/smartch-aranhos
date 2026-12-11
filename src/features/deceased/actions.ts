"use server";

import { requireSession } from "@/lib/auth/session";
import {
  getRegistryCountsByHealthCenter,
  getRegistryHomeVisits,
  isValidRegistryHomeVisitRequest,
  parseRegistrySearchForm,
  searchRegistryPatients,
  type RegistryHomeVisitRequest,
  type RegistryHomeVisitState,
  type RegistrySearchResponse,
} from "@/features/registry/queries";
import { deceasedQueryConfig } from "./config";

export async function loadDeceasedHomeVisits(
  request: RegistryHomeVisitRequest,
): Promise<RegistryHomeVisitState> {
  await requireSession();

  if (!isValidRegistryHomeVisitRequest(request)) {
    return {
      status: "error",
      message: "เงื่อนไขสำหรับเรียกดูประวัติเยี่ยมบ้านไม่ถูกต้อง",
    };
  }

  try {
    const result = await getRegistryHomeVisits(
      deceasedQueryConfig,
      request.hn,
      { startDate: request.startDate, endDate: request.endDate },
      request.filter,
      request.page,
    );
    if (!result) {
      return {
        status: "error",
        message: "ไม่พบข้อมูลผู้ป่วยที่เสียชีวิตรายนี้ในช่วงวันที่ค้นหา",
      };
    }
    return { status: "success", ...result };
  } catch {
    return {
      status: "error",
      message: "อ่านประวัติเยี่ยมบ้านจาก HOSxP ไม่สำเร็จ",
    };
  }
}

export async function searchDeceased(
  form: FormData,
): Promise<RegistrySearchResponse> {
  await requireSession();

  const parsed = parseRegistrySearchForm(form);
  if (!parsed.ok) {
    return { status: "error", message: parsed.message };
  }

  const filters = { ...parsed.filters, status: "deceased" as const };
  const { page } = parsed;

  try {
    const [searchResult, chartData] = await Promise.all([
      searchRegistryPatients(deceasedQueryConfig, filters, page),
      getRegistryCountsByHealthCenter(deceasedQueryConfig, filters),
    ]);

    return {
      status: "success",
      filters,
      chartData,
      page,
      ...searchResult,
    };
  } catch {
    return {
      status: "error",
      message:
        "อ่านข้อมูลจาก HOSxP ไม่สำเร็จ กรุณาลองใหม่หรือติดต่อผู้ดูแลระบบ",
    };
  }
}
