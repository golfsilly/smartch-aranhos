export type CtPttypeGroup = "all" | "ucs" | "ofc_lgo" | "sss" | "other";

export const ctPttypeOptions: readonly {
  value: CtPttypeGroup;
  label: string;
}[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "ucs", label: "สิทธิ บัตรทอง (UCS)" },
  { value: "ofc_lgo", label: "สิทธิ ข้าราชการ / อปท. (OFC/LGO)" },
  { value: "sss", label: "สิทธิ ประกันสังคม (SSS)" },
  { value: "other", label: "สิทธิ อื่นๆ" },
];

export type CtScanFilters = {
  startDate: string;
  endDate: string;
  pttypeGroup: CtPttypeGroup;
  term: string;
};

export type CtScanRow = {
  vstdate: string;
  hn: string;
  icode: string;
  cid: string | null;
  fullName: string;
  phone: string | null;
  pttypeName: string | null;
  hipdataCode: string | null;
  ctName: string | null;
  qty: number;
  unitPrice: number;
  sumPrice: number;
  department: string;
  icd9: string | null;
};

export type CtScanPttypeSummary = {
  group: string;
  items: number;
  patients: number;
  amount: number;
};

export type CtScanReportData = {
  rows: CtScanRow[];
  totalAmount: number;
  totalItems: number;
  totalQty: number;
  totalPatients: number;
  truncated: boolean;
  byPttype: CtScanPttypeSummary[];
};
