export type ActionPriority = "critical" | "high" | "medium";

export type OverdueRegistryKey =
  | "palliative"
  | "cancer"
  | "stroke"
  | "psychiatry"
  | "ckd"
  | "copd"
  | "ami_acs";

export type OverdueVisitFilters = {
  registry: OverdueRegistryKey;
  overdueDays: 30 | 60 | 90;
  lookbackDays: 180 | 365;
  healthCenterId: string;
};

export type OverdueHomeVisitRow = {
  hn: string;
  fullName: string;
  age: number | null;
  phone: string | null;
  healthCenter: string;
  area: string | null;
  lastVisit: string;
  pdx: string | null;
  homeVisitCount: number;
  lastHomeVisitDate: string | null;
  daysSinceLastHomeVisit: number | null;
  latestPainScore: number | null;
  priority: ActionPriority;
  priorityLabel: string;
  reasonText: string;
};

export type MissedAppointmentFilters = {
  lookbackDays: 7 | 14 | 30 | 60;
  scope: "registries" | "all";
  healthCenterId: string;
};

export type MissedAppointmentRow = {
  hn: string;
  fullName: string;
  age: number | null;
  phone: string | null;
  healthCenter: string;
  nextDate: string;
  nextTime: string | null;
  daysOverdue: number;
  clinicName: string;
  doctorName: string | null;
  appCause: string | null;
  note: string | null;
  contactPoint: string | null;
  registryHint: string | null;
  priority: ActionPriority;
  priorityLabel: string;
};

export type ActionQueueHealthCenterBucket = {
  name: string;
  critical: number;
  high: number;
  medium: number;
  total: number;
};

export type OverdueHomeVisitData = {
  filters: OverdueVisitFilters;
  totalOverdue: number;
  criticalCount: number;
  neverVisitedCount: number;
  highPainCount: number;
  withPhoneCount: number;
  byHealthCenter: ActionQueueHealthCenterBucket[];
  rows: OverdueHomeVisitRow[];
};

export type MissedAppointmentData = {
  filters: MissedAppointmentFilters;
  totalDefaulters: number;
  criticalCount: number;
  overdueOver14DaysCount: number;
  withPhoneCount: number;
  uniqueClinicsCount: number;
  byHealthCenter: ActionQueueHealthCenterBucket[];
  rows: MissedAppointmentRow[];
};

export const OVERDUE_REGISTRY_OPTIONS: readonly {
  key: OverdueRegistryKey;
  label: string;
  code: string;
}[] = [
  { key: "palliative", label: "Palliative Care (ประคับประคอง)", code: "Z515" },
  { key: "cancer", label: "Cancer Care (โรคมะเร็ง)", code: "C00–C97" },
  { key: "stroke", label: "Stroke Care (หลอดเลือดสมอง)", code: "I60–I69" },
  { key: "psychiatry", label: "Psychiatry (จิตเวช)", code: "F00–F90" },
  { key: "ckd", label: "CKD Care (ไตเรื้อรังระยะสุดท้าย)", code: "N185" },
  { key: "copd", label: "COPD Care (หลอดลมอุดกั้นเรื้อรัง)", code: "J44" },
  { key: "ami_acs", label: "AMI / ACS (หัวใจขาดเลือด)", code: "I20–I52" },
];
