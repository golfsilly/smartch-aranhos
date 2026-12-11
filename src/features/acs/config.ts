import type { ClinicalRegistryQueryConfig } from "@/features/registry/queries";

export const acsQueryConfig: ClinicalRegistryQueryConfig = {
  id: "acs",
  // ICD-10 I20–I28 (ischaemic & pulmonary heart disease) and I30–I52 (other forms of heart disease)
  diagnosisSql:
    "((ov.pdx >= 'I20' AND ov.pdx < 'I29') OR (ov.pdx >= 'I30' AND ov.pdx < 'I53'))",
};

export const acsReportCopy = {
  reportPath: "/acs/reports",
  heading: "ระบบรายงานผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลัน",
  loadingLabel: "กำลังโหลดรายงานผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลัน",
  rpstChartTitle:
    "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลันแยกตาม รพ.สต.",
  rpstDescription:
    "นับจำนวนผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลันและโรคหัวใจ (รหัสวินิจฉัยหลัก I20–I28, I30–I52) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต.",
  cohortDescription:
    "นับผู้ป่วยคนละหนึ่งครั้งจากรหัสวินิจฉัยหลักกลุ่ม I20–I28 และ I30–I52 รายใหม่คือผู้ที่พบรหัสนี้ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการ",
} as const;
