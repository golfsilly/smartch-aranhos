import type { ClinicalRegistryQueryConfig } from "@/features/registry/queries";

export const amiQueryConfig: ClinicalRegistryQueryConfig = {
  id: "ami",
  diagnosisSql: "(ov.pdx BETWEEN 'I210' AND 'I212' OR ov.pdx IN ('I214', 'I252'))",
};

export const amiReportCopy = {
  reportPath: "/ami/reports",
  heading: "ระบบรายงานผู้ป่วยหัวใจขาดเลือดเฉียบพลัน",
  loadingLabel: "กำลังโหลดรายงานผู้ป่วยหัวใจขาดเลือดเฉียบพลัน",
  rpstChartTitle:
    "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยหัวใจขาดเลือดเฉียบพลันแยกตาม รพ.สต.",
  rpstDescription:
    "นับจำนวนผู้ป่วยหัวใจขาดเลือดเฉียบพลัน (รหัสวินิจฉัยหลัก I210–I212, I214, I252) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต.",
  cohortDescription:
    "นับผู้ป่วยคนละหนึ่งครั้งจากรหัสวินิจฉัยหลัก I210–I212, I214 และ I252 รายใหม่คือผู้ที่พบรหัสนี้ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการ",
} as const;
