"use server";

import { logDataAccess } from "@/lib/audit/access-log";
import { requireSession } from "@/lib/auth/session";
import { isDate } from "@/features/palliative/lib/search-dates";
import type { HomeVisitFilter } from "@/features/palliative/queries";
import {
  cancerHomeVisitPageSize,
  cancerSearchPageSize,
  getCancerCountsByHealthCenter,
  getCancerHomeVisits,
  searchCancerPatients,
  type CancerFilters,
  type CancerHealthCenterCount,
  type CancerPatient,
} from "./queries";

export type CancerSearchResult = {
  status: "success";
  filters: CancerFilters;
  patients: CancerPatient[];
  chartData: CancerHealthCenterCount[];
  page: number;
  hasNextPage: boolean;
};

type CancerSearchResponse =
  | CancerSearchResult
  | { status: "error"; message: string };

function isValidPage(page: number, pageSize: number) {
  return (
    Number.isSafeInteger(page) &&
    page >= 1 &&
    Number.isSafeInteger(page * pageSize)
  );
}

type HomeVisitRequest = {
  hn: string;
  startDate: string;
  endDate: string;
  filter: HomeVisitFilter;
  page: number;
};

export type CancerHomeVisitState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | ({
      status: "success";
    } & NonNullable<Awaited<ReturnType<typeof getCancerHomeVisits>>>);

export async function loadCancerHomeVisits(
  request: HomeVisitRequest,
): Promise<CancerHomeVisitState> {
  const session = await requireSession();

  const { hn, startDate, endDate, filter, page } = request ?? {};
  if (
    typeof hn !== "string" ||
    hn.length < 1 ||
    hn.length > 9 ||
    !isDate(startDate) ||
    !isDate(endDate) ||
    startDate > endDate ||
    (filter !== "all" && filter !== "family") ||
    !isValidPage(page, cancerHomeVisitPageSize)
  ) {
    return {
      status: "error",
      message: "เงื่อนไขสำหรับเรียกดูประวัติเยี่ยมบ้านไม่ถูกต้อง",
    };
  }

  try {
    const result = await getCancerHomeVisits(
      hn,
      { startDate, endDate },
      filter,
      page,
    );
    if (!result) {
      return {
        status: "error",
        message: "ไม่พบผู้ป่วยโรคมะเร็งรายนี้ในช่วงวันที่ค้นหา",
      };
    }
    if (page === 1) {
      void logDataAccess({
        action: "home_visit_view",
        resource: "cancer",
        targetHn: result.patient.hn,
        targetLabel: result.patient.fullName,
        detail: `ดูประวัติเยี่ยมบ้าน (${filter === "family" ? "Z718 Advance Care Planning" : "ทั้งหมด"})`,
        actor: {
          id: session.user.id,
          name: session.user.name || session.user.email,
          role: session.user.role,
        },
      });
    }
    return { status: "success", ...result };
  } catch {
    return {
      status: "error",
      message: "อ่านประวัติเยี่ยมบ้านจาก HOSxP ไม่สำเร็จ",
    };
  }
}

export async function searchCancer(
  form: FormData,
): Promise<CancerSearchResponse> {
  await requireSession();

  const startDate = String(form.get("startDate") ?? "");
  const endDate = String(form.get("endDate") ?? "");
  const term = String(form.get("term") ?? "")
    .trim()
    .replace(/\s+/gu, " ");
  const healthCenterId = String(form.get("healthCenterId") ?? "all").trim();
  const status = form.get("status");
  const page = Number(form.get("page") ?? 1);

  if (!isDate(startDate) || !isDate(endDate) || startDate > endDate) {
    return { status: "error", message: "กรุณาเลือกช่วงวันที่ให้ถูกต้อง" };
  }
  if (
    term.length > 100 ||
    healthCenterId.length > 32 ||
    (status !== "all" && status !== "alive" && status !== "deceased") ||
    !isValidPage(page, cancerSearchPageSize)
  ) {
    return { status: "error", message: "กรุณาตรวจสอบเงื่อนไขการค้นหา" };
  }

  const filters: CancerFilters = {
    startDate,
    endDate,
    term,
    healthCenterId: healthCenterId || "all",
    status,
  };

  try {
    const [searchResult, chartData] = await Promise.all([
      searchCancerPatients(filters, page),
      getCancerCountsByHealthCenter(filters),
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
