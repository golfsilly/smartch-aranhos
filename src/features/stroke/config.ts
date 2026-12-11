import type { ClinicalRegistryQueryConfig } from "@/features/registry/queries";

export const strokeQueryConfig: ClinicalRegistryQueryConfig = {
  id: "stroke",
  // ICD-10 cerebrovascular diseases block I60–I69 (includes I690–I698 subcodes)
  diagnosisSql: "(ov.pdx >= 'I60' AND ov.pdx < 'I70')",
};

export const strokeReportCopy = {
  reportPath: "/stroke/reports",
  heading: "ระบบรายงานผู้ป่วยโรคหลอดเลือดสมอง",
  loadingLabel: "กำลังโหลดรายงานผู้ป่วยโรคหลอดเลือดสมอง",
  rpstChartTitle: "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยโรคหลอดเลือดสมองแยกตาม รพ.สต.",
  rpstDescription:
    "นับจำนวนผู้ป่วยโรคหลอดเลือดสมอง (รหัสวินิจฉัยหลัก I60–I69) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต.",
  cohortDescription:
    "นับผู้ป่วยคนละหนึ่งครั้งจากรหัสวินิจฉัยหลักกลุ่มโรคหลอดเลือดสมอง (I60–I69) รายใหม่คือผู้ที่พบรหัสนี้ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการ",
} as const;
