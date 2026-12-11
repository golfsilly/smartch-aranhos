"use server";

import { logDataAccess } from "@/lib/audit/access-log";
import { requireSession } from "@/lib/auth/session";
import type { PatientEmrData, PatientSearchMatch } from "./model";
import { findPatientMatches, getPatientEmr } from "./queries";

export type PatientEmrActionState =
  | {
      status: "idle";
      message: string;
      data: null;
      matches: PatientSearchMatch[];
    }
  | {
      status: "success";
      message: string;
      data: PatientEmrData;
      matches: PatientSearchMatch[];
    }
  | {
      status: "matches";
      message: string;
      data: null;
      matches: PatientSearchMatch[];
    }
  | {
      status: "error";
      message: string;
      data: null;
      matches: PatientSearchMatch[];
    };

export async function resolvePatientEmrQuery(
  rawInput: string,
): Promise<PatientEmrActionState> {
  const session = await requireSession();
  const actor = {
    id: session.user.id,
    name: session.user.name || session.user.email,
    role: session.user.role,
  };

  const rawQuery = rawInput.trim().replace(/\s+/gu, " ");

  if (!rawQuery) {
    return {
      status: "error",
      message: "กรุณาระบุ HN, เลขบัตรประชาชน 13 หลัก, ชื่อ หรือนามสกุล",
      data: null,
      matches: [],
    };
  }
  if (rawQuery.length > 100) {
    return {
      status: "error",
      message: "คำค้นหายาวเกินไป กรุณาตรวจสอบอีกครั้ง",
      data: null,
      matches: [],
    };
  }

  try {
    const matches = await findPatientMatches(rawQuery);

    if (!matches.length) {
      void logDataAccess({
        action: "emr_search",
        resource: "patient-emr",
        detail: `ค้นหา "${rawQuery}" (ไม่พบข้อมูล)`,
        actor,
      });
      return {
        status: "error",
        message: "ไม่พบข้อมูลผู้ป่วยจากคำค้นหาที่ระบุ",
        data: null,
        matches: [],
      };
    }

    if (matches.length > 1) {
      void logDataAccess({
        action: "emr_search",
        resource: "patient-emr",
        detail: `ค้นหา "${rawQuery}" พบ ${matches.length} ราย`,
        actor,
      });
      return {
        status: "matches",
        message: `พบผู้ป่วย ${matches.length.toLocaleString("th-TH")} ราย กรุณาเลือกบุคคลที่ต้องการเปิดเวชระเบียน`,
        data: null,
        matches,
      };
    }

    const data = await getPatientEmr(matches[0].hn);
    if (!data) {
      return {
        status: "error",
        message: "ไม่พบข้อมูลประวัติผู้ป่วยรายนี้ใน HOSxP",
        data: null,
        matches: [],
      };
    }

    await logDataAccess({
      action: "emr_view",
      resource: "patient-emr",
      targetHn: data.patient.hn,
      targetLabel: data.patient.name,
      detail: `เปิดดูเวชระเบียน EMR (${data.visits.length} VN ล่าสุด · สัญญาณเตือนแพ้ยา ${data.safetySignals.length} รายการ)`,
      actor,
    });

    return {
      status: "success",
      message: "โหลดเวชระเบียนผู้ป่วยแล้ว",
      data,
      matches: [],
    };
  } catch {
    return {
      status: "error",
      message:
        "ไม่สามารถอ่านข้อมูลเวชระเบียนจาก HOSxP ได้ กรุณาลองใหม่หรือติดต่อผู้ดูแลระบบ",
      data: null,
      matches: [],
    };
  }
}

export async function searchPatientEmr(
  _previousState: PatientEmrActionState,
  formData: FormData,
): Promise<PatientEmrActionState> {
  const rawQuery = String(formData.get("query") ?? formData.get("hn") ?? "");
  return resolvePatientEmrQuery(rawQuery);
}
