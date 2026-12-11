export type PatientEmrMedicationType = "medication" | "stopped-medication";

export type PatientEmrSafetySignalType = "adr" | "allergy";

export type PatientEmrDrugProfile = {
  icode: string;
  name: string;
  genericName: string | null;
  strength: string | null;
  units: string | null;
  packQuantity: string | null;
  dosageform: string | null;
  istatus: string | null;
  ttmtCode: string | null;
  therapeutic: string | null;
  did: string | null;
  drugnote: string | null;
  sksDrugCode: string | null;
  tpuCodeList: string | null;
  unitprice: string | null;
  ipdPrice: string | null;
  price2: string | null;
  price3: string | null;
  ipdPrice2: string | null;
  ipdPrice3: string | null;
};

export type PatientEmrMedication = {
  id: string;
  type: PatientEmrMedicationType;
  title: string;
  detail: string;
  icode: string | null;
  quantity: number | null;
  drugProfile: PatientEmrDrugProfile | null;
};

export type PatientEmrVisit = {
  id: string;
  date: string;
  title: string;
  detail: string;
  vn: string;
  medications: PatientEmrMedication[];
};

export type PatientEmrSafetySignal = {
  id: string;
  date: string;
  type: PatientEmrSafetySignalType;
  title: string;
  detail: string;
  alert: boolean;
};

export type PatientEmrPatient = {
  hn: string;
  name: string;
  cidMasked: string | null;
  sex: string | null;
  birthDate: string | null;
  age: {
    years: number;
    months: number;
    days: number;
  } | null;
  phone: string | null;
  address: string | null;
};

export type PatientSearchMatch = {
  hn: string;
  name: string;
  sex: string | null;
  birthDate: string | null;
  phone: string | null;
};

export type PatientVisitScreening = {
  visitDate: string | null;
  visitTime: string | null;
  specialty: string | null;
  coverage: string | null;
  weight: number | null;
  height: number | null;
  bmi: number | null;
  systolicBloodPressure: number | null;
  diastolicBloodPressure: number | null;
  pulse: number | null;
  temperature: number | null;
  respiratoryRate: number | null;
  examiningDoctor: string | null;
  historyTaker: string | null;
  serviceShift: string | null;
  chiefComplaint: string | null;
  physicalExam: string | null;
};

export type PatientVisitLab = {
  id: string;
  name: string;
  result: string | null;
  unit: string | null;
  normalValue: string | null;
  abnormal: boolean;
  critical: boolean;
  confirmed: boolean;
};

export type PatientVisitXray = {
  id: string;
  name: string;
  requestDoctorName: string | null;
  orderDate: string | null;
  orderTime: string | null;
  examinedTime: string | null;
  reportDate: string | null;
  reportTime: string | null;
  report: string | null;
  confirmed: boolean;
  normal: boolean | null;
};

export type PatientVisitDiagnosis = {
  id: string;
  code: string;
  name: string | null;
  type: string | null;
};

export type PatientVisitDetail = {
  screening: PatientVisitScreening | null;
  labs: PatientVisitLab[];
  xrays: PatientVisitXray[];
  diagnoses: PatientVisitDiagnosis[];
};

export type PatientEmrData = {
  patient: PatientEmrPatient;
  visits: PatientEmrVisit[];
  safetySignals: PatientEmrSafetySignal[];
  visitDetails: Record<string, PatientVisitDetail>;
};
