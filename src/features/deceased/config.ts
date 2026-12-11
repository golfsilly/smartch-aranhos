import type { ClinicalRegistryQueryConfig } from "@/features/registry/queries";

export const deceasedQueryConfig: ClinicalRegistryQueryConfig = {
  id: "deceased",
  // Deceased patients in Palliative Care registry (Z515 in pdx or dx0-dx5 + pt.death = 'Y')
  diagnosisSql: "'Z515' IN (ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5)",
  lockedStatus: "deceased",
  includeZ718: true,
};

export const deceasedReportCopy = {
  reportPath: "/palliative/deceased/reports",
  heading: "ระบบรายงานผู้ป่วยที่เสียชีวิต",
  loadingLabel: "กำลังโหลดรายงานผู้ป่วยที่เสียชีวิต",
  rpstChartTitle: "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยที่เสียชีวิตแยกตาม รพ.สต.",
  rpstDescription:
    "นับจำนวนผู้ป่วยที่เสียชีวิตในกลุ่มดูแลประคับประคอง (รหัส Z515 และสถานะเสียชีวิตใน HOSxP) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต.",
  cohortDescription:
    "นับผู้ป่วยที่เสียชีวิตในกลุ่มรหัส Z515 คนละหนึ่งครั้ง รายใหม่คือผู้ที่พบรหัส Z515 ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการ",
} as const;
