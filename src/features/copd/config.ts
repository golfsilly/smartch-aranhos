import type { ClinicalRegistryQueryConfig } from "@/features/registry/queries";

export const copdQueryConfig: ClinicalRegistryQueryConfig = {
  id: "copd",
  diagnosisSql: "ov.pdx LIKE 'J44%'",
};

export const copdReportCopy = {
  reportPath: "/copd/reports",
  heading: "ระบบรายงานผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง",
  loadingLabel: "กำลังโหลดรายงานผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง",
  rpstChartTitle:
    "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรังแยกตาม รพ.สต.",
  rpstDescription:
    "นับจำนวนผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง (รหัสวินิจฉัยหลัก J44) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต.",
  cohortDescription:
    "นับผู้ป่วยคนละหนึ่งครั้งจากรหัสวินิจฉัยหลักกลุ่มโรคหลอดลมอุดกั้นเรื้อรัง (J44) รายใหม่คือผู้ที่พบรหัสนี้ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการ",
} as const;
