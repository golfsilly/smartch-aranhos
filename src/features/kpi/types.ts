export type KpiStatus = "pass" | "below" | "monitor";

export type KpiIndicator = {
  id: string;
  code: string;
  category: string;
  title: string;
  description: string;
  numerator: number;
  denominator: number;
  numeratorLabel: string;
  denominatorLabel: string;
  rate: number | null;
  targetPercent: number | null;
  unit: string;
  status: KpiStatus;
  href: string;
};

export type KpiMonthlyPoint = {
  monthKey: string; // YYYY-MM
  label: string; // e.g. ต.ค. 69
  targetPatients: number;
  visitedPatients: number;
  homeVisits: number;
  coverageRate: number;
};

export type KpiRpstRow = {
  id: string;
  name: string;
  targetPatients: number;
  visitedPatients: number;
  homeVisits: number;
  coverageRate: number;
};

export type KpiCohortRow = {
  id: string;
  label: string;
  code: string;
  href: string;
  newPatients: number;
  returningPatients: number;
  totalPatients: number;
  visitedPatients: number;
  coverageRate: number;
};

export type KpiCtSummary = {
  totalItems: number;
  totalPatients: number;
  totalAmount: number;
  avgPerPatient: number;
  byPttype: {
    group: string;
    items: number;
    patients: number;
    amount: number;
  }[];
};

export type KpiFilters = {
  startDate: string;
  endDate: string;
  healthCenterId: string;
};

export type KpiDashboardData = {
  filters: KpiFilters;
  indicators: KpiIndicator[];
  passedCount: number;
  evaluatedCount: number;
  overallCoverageRate: number;
  totalTargetPatients: number;
  totalVisitedPatients: number;
  totalHomeVisits: number;
  monthlyTrend: KpiMonthlyPoint[];
  byRpst: KpiRpstRow[];
  cohorts: KpiCohortRow[];
  ctSummary: KpiCtSummary;
};

export type KpiIndicatorPatientRow = {
  hn: string;
  fullName: string;
  phone: string | null;
  healthCenter: string;
  lastVisit: string;
  met: boolean;
  metLabel: string;
};
