export type EclaimGapStatus = "gap" | "reimbursed";

export type EclaimGapPriority = "high_uc" | "medium_uc" | "other_scheme" | "reimbursed";

export type EclaimGapFilters = {
  startDate: string;
  endDate: string;
  healthCenterId: string;
  status: "all" | "alive" | "deceased";
};

export type EclaimGapPatientRow = {
  hn: string;
  fullName: string;
  phone: string | null;
  age: number | null;
  lastVisit: string;
  firstVisit: string;
  visitCount: number;
  homeVisitCount: number;
  hasZ718: boolean;
  pdx: string | null;
  healthCenter: string;
  pttypeName: string;
  coverageGroup: string;
  isUcScheme: boolean;
  deceased: boolean;
  claimStatus: EclaimGapStatus;
  priority: EclaimGapPriority;
  priorityLabel: string;
  reimbursedAmount: number;
  claimCount: number;
  latestRep: string | null;
  latestPeriodLabel: string | null;
};

export type EclaimGapHealthCenterSummary = {
  name: string;
  total: number;
  reimbursed: number;
  gap: number;
  reimbursementRate: number;
  reimbursedAmount: number;
};

export type EclaimGapCoverageSummary = {
  coverageGroup: string;
  total: number;
  reimbursed: number;
  gap: number;
  reimbursementRate: number;
  reimbursedAmount: number;
};

export type EclaimGapData = {
  filters: EclaimGapFilters;
  rcmConnected: boolean;
  rcmError: string | null;
  totalServedPatients: number;
  reimbursedPatients: number;
  gapPatients: number;
  ucGapPatients: number;
  reimbursementRate: number;
  totalReimbursedAmount: number;
  averagePerReimbursed: number;
  estimatedUcGapBaht: number;
  byHealthCenter: EclaimGapHealthCenterSummary[];
  byCoverage: EclaimGapCoverageSummary[];
  rows: EclaimGapPatientRow[];
};
