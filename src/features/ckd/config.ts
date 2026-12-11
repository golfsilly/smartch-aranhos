import type { ClinicalRegistryQueryConfig } from "@/features/registry/queries";

export const ckdQueryConfig: ClinicalRegistryQueryConfig = {
  id: "ckd",
  diagnosisSql: "ov.pdx LIKE 'N185%'",
};

export const ckdReportCopy = {
  reportPath: "/ckd/reports",
  heading: "ระบบรายงานผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย",
  loadingLabel: "กำลังโหลดรายงานผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย",
  rpstChartTitle:
    "กราฟแท่งแสดงข้อมูลทะเบียนผู้ป่วยโรคไตเรื้อรังระยะสุดท้ายแยกตาม รพ.สต.",
  rpstDescription:
    "นับจำนวนผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย (รหัสวินิจฉัยหลัก N185) คนละหนึ่งครั้งในช่วงวันที่เลือก แยกตามหน่วยบริการ รพ.สต.",
  cohortDescription:
    "นับผู้ป่วยคนละหนึ่งครั้งจากรหัสวินิจฉัยหลักโรคไตเรื้อรังระยะสุดท้าย (N185) รายใหม่คือผู้ที่พบรหัสนี้ครั้งแรกในช่วงที่เลือก รายเก่าคือผู้ที่เคยพบรหัสนี้ก่อนช่วงที่เลือกและกลับมารับบริการ",
} as const;
