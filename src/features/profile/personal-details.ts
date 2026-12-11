import "server-only";

import { getBangkokDate } from "@/lib/dates";
import { personalFieldNames, profilePositionMaxLength, type ProfilePersonalDetails } from "./profile-data";

export const personalDetailsSelect = {
  position: true,
  positionLevel: true,
  nationalId: true,
  phone: true,
  birthDate: true,
} as const;

type PersonalRecord = {
  position: string | null;
  positionLevel: string | null;
  nationalId: string | null;
  phone: string | null;
  birthDate: Date | null;
};

export function serializePersonalDetails(record: PersonalRecord | null): ProfilePersonalDetails {
  return {
    position: record?.position ?? "",
    positionLevel: record?.positionLevel ?? "",
    nationalId: record?.nationalId ?? "",
    phone: record?.phone ?? "",
    birthDate: record?.birthDate?.toISOString().slice(0, 10) ?? "",
  };
}

function normalizeDigits(value: string) {
  return value.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50));
}

export function parsePersonalDetails(form: FormData) {
  const fields = personalFieldNames.map((field) => form.get(field));
  if (fields.some((value) => value !== null && typeof value !== "string")) {
    return { error: "ข้อมูลส่วนตัวไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง" } as const;
  }
  if (fields.every((value) => value === null)) return { data: undefined } as const;

  const [position, positionLevel, idInput, phoneInput, dateInput] = fields.map((value) =>
    typeof value === "string" ? value.trim() || null : undefined,
  );
  if ((position?.length ?? 0) > profilePositionMaxLength || (positionLevel?.length ?? 0) > profilePositionMaxLength) {
    return { error: "ตำแหน่งและระดับตำแหน่งกรอกได้ไม่เกิน 100 ตัวอักษรต่อช่อง" } as const;
  }

  const nationalId = idInput ? normalizeDigits(idInput).replace(/[\s-]/gu, "") : idInput;
  if (idInput && !/^\d{13}$/.test(nationalId ?? "")) {
    return { error: "กรุณากรอกเลขบัตรประชาชนให้ครบ 13 หลัก" } as const;
  }

  const phone = phoneInput ? normalizeDigits(phoneInput).replace(/[\s().-]/gu, "") : phoneInput;
  if (phoneInput && !/^\+?\d{7,15}$/.test(phone ?? "")) {
    return { error: "กรุณากรอกเบอร์โทรให้ถูกต้อง" } as const;
  }

  let birthDate: Date | null | undefined = dateInput === null ? null : undefined;
  if (dateInput) {
    const date = new Date(`${dateInput}T00:00:00Z`);
    if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(dateInput) || !Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== dateInput || dateInput > getBangkokDate()) {
      return { error: "กรุณาเลือกวันเกิดที่ถูกต้องและไม่เกินวันนี้" } as const;
    }
    birthDate = date;
  }

  return { data: { position, positionLevel, nationalId, phone, birthDate } } as const;
}
