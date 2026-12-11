import type { ClinicalRegistryQueryConfig } from "@/features/registry/queries";

export const livingQueryConfig: ClinicalRegistryQueryConfig = {
  id: "living",
  // Living patients in Palliative Care registry (Z515 in pdx or dx0-dx5 + not deceased)
  diagnosisSql: "'Z515' IN (ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5)",
  lockedStatus: "alive",
  includeZ718: true,
};

export const livingReportCopy = {
  reportPath: "/palliative/living/reports",
  heading: "ระบบรายงานผู้ป่วยที่ยังมีชีวิต",
  loadingLabel: "กำลังโหลดรายงานผู้ป่วยที่ยังมีชีวิต",
  rpstChartTitle: "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยที่ยังมีชีวิตแยกตาม รพ.สต.",
  rpstDescription:
    "นับจำนวนผู้ป่วยที่ยังมีชีวิตในกลุ่มดูแลประคับประคอง (รหัส Z515 และยังไม่พบข้อมูลเสียชีวิตใน HOSxP) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต.",
  cohortDescription:
    "นับผู้ป่วยที่ยังมีชีวิตในกลุ่มรหัส Z515 คนละหนึ่งครั้ง รายใหม่คือผู้ที่พบรหัส Z515 ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการ",
} as const;
