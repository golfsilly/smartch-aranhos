import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { cacheLife } from "next/cache";
import { logDataAccess } from "@/lib/audit/access-log";
import { readHosxp } from "@/lib/hosxp/read";
import { isDate, type SearchDates } from "@/features/palliative/lib/search-dates";
import type {
  HomeVisitFilter,
  PalliativeHomeVisit,
  PalliativePatientProfile,
} from "@/features/palliative/queries";

export type ClinicalRegistryQueryConfig = {
  id: string;
  diagnosisSql: string;
  communityServiceSql?: string;
  includeVisitVitalsAndMeds?: boolean;
  lockedStatus?: "alive" | "deceased";
  includeZ718?: boolean;
};

export type RegistryFilters = {
  startDate: string;
  endDate: string;
  term: string;
  healthCenterId: string;
  status: "all" | "alive" | "deceased";
};

export type RegistryHealthCenterOption = {
  id: string;
  name: string;
};

export type RegistryHealthCenterCount = {
  id: string;
  name: string;
  count: number;
};

export type RegistryPatient = {
  hn: string;
  fullName: string;
  phone: string | null;
  lastVisit: string;
  lastHomeVisit: string | null;
  pdx: string | null;
  pttypeName: string | null;
  hasZ718?: boolean;
  address: string | null;
  area: string | null;
  healthCenter: string | null;
  deceased: boolean;
  hasCommunityService: boolean;
  homeVisitCount: number;
};

export type RegistrySearchResult = {
  status: "success";
  filters: RegistryFilters;
  patients: RegistryPatient[];
  chartData: RegistryHealthCenterCount[];
  page: number;
  hasNextPage: boolean;
};

export type RegistrySearchResponse =
  | RegistrySearchResult
  | { status: "error"; message: string };

export type RegistryHomeVisitRequest = {
  hn: string;
  startDate: string;
  endDate: string;
  filter: HomeVisitFilter;
  page: number;
};

export type RegistryHomeVisitState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | ({
      status: "success";
    } & NonNullable<Awaited<ReturnType<typeof getRegistryHomeVisits>>>);

type PatientRow = RowDataPacket &
  Omit<RegistryPatient, "deceased" | "hasCommunityService" | "homeVisitCount" | "hasZ718" | "lastHomeVisit"> & {
    lastHomeVisit: string | Date | null;
    deceased: number;
    hasCommunityService: number;
    homeVisitCount: number | string;
    hasZ718?: number;
  };

type HomeVisitNote = {
  vn: string;
  visitDate: string | null;
  staffName: string | null;
  chiefComplaint: string | null;
  history: string | null;
  pulse?: number | string | null;
  rr?: number | string | null;
  bps?: number | string | null;
  bpd?: number | string | null;
};

export const registrySearchPageSize = 500;
export const registryHomeVisitPageSize = 20;

const diagnosisColumns = "ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5";
const defaultCommunityServiceTypes =
  "oc.ovst_community_service_type_id BETWEEN 1 AND 103";

function getCommunityServiceSql(config: ClinicalRegistryQueryConfig) {
  return config.communityServiceSql ?? defaultCommunityServiceTypes;
}
const patientFullName = "CONCAT_WS(' ', CONCAT_WS('', pt.pname, pt.fname), pt.lname)";
const patientPhone =
  "COALESCE(NULLIF(NULLIF(TRIM(pt.hometel), ''), '-'), NULLIF(NULLIF(TRIM(pt.informtel), ''), '-'))";
const patientArea = `(SELECT th.full_name FROM thaiaddress th
  WHERE th.addressid = CONCAT(pt.chwpart, pt.amppart, pt.tmbpart)
  ORDER BY th.full_name LIMIT 1)`;
const patientHealthCenter = `(SELECT zn.rpst_name FROM zbm_rpst zr
  JOIN zbm_rpst_name zn ON zn.rpst_id = zr.rpst_id
  WHERE zr.chwpart = pt.chwpart AND zr.amppart = pt.amppart
    AND zr.tmbpart = pt.tmbpart AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
  ORDER BY zr.rpst_id, zn.rpst_name LIMIT 1)`;

export function isValidRegistryPage(page: number, pageSize: number) {
  return (
    Number.isSafeInteger(page) &&
    page >= 1 &&
    Number.isSafeInteger(page * pageSize)
  );
}

export function parseRegistrySearchForm(
  form: FormData,
):
  | { ok: true; filters: RegistryFilters; page: number }
  | { ok: false; message: string } {
  const startDate = String(form.get("startDate") ?? "");
  const endDate = String(form.get("endDate") ?? "");
  const term = String(form.get("term") ?? "")
    .trim()
    .replace(/\s+/gu, " ");
  const healthCenterId = String(form.get("healthCenterId") ?? "all").trim();
  const status = form.get("status");
  const page = Number(form.get("page") ?? 1);

  if (!isDate(startDate) || !isDate(endDate) || startDate > endDate) {
    return { ok: false, message: "กรุณาเลือกช่วงวันที่ให้ถูกต้อง" };
  }
  if (
    term.length > 100 ||
    healthCenterId.length > 32 ||
    (status !== "all" && status !== "alive" && status !== "deceased") ||
    !isValidRegistryPage(page, registrySearchPageSize)
  ) {
    return { ok: false, message: "กรุณาตรวจสอบเงื่อนไขการค้นหา" };
  }

  return {
    ok: true,
    filters: {
      startDate,
      endDate,
      term,
      healthCenterId: healthCenterId || "all",
      status,
    },
    page,
  };
}

export function isValidRegistryHomeVisitRequest(
  request: RegistryHomeVisitRequest,
): boolean {
  const { hn, startDate, endDate, filter, page } = request ?? {};
  return !(
    typeof hn !== "string" ||
    hn.length < 1 ||
    hn.length > 9 ||
    !isDate(startDate) ||
    !isDate(endDate) ||
    startDate > endDate ||
    (filter !== "all" && filter !== "family") ||
    !isValidRegistryPage(page, registryHomeVisitPageSize)
  );
}

function buildPatientConditions(
  filters: Pick<RegistryFilters, "term" | "status" | "healthCenterId">,
  config?: Pick<ClinicalRegistryQueryConfig, "lockedStatus">,
) {
  const term = filters.term.replace(/[=%_]/g, "=$&");
  const conditions: string[] = [];
  const params: string[] = [];

  if (term) {
    conditions.push(`(pt.hn LIKE ? ESCAPE '=' OR CONCAT_WS(' ', pt.fname, pt.lname) LIKE ? ESCAPE '='
      OR ${patientFullName} LIKE ? ESCAPE '=')`);
    params.push(`${term}%`, `%${term}%`, `%${term}%`);
  }

  if (filters.healthCenterId === "none") {
    conditions.push(`NOT EXISTS (
      SELECT 1 FROM zbm_rpst zr
      WHERE zr.chwpart = pt.chwpart
        AND zr.amppart = pt.amppart
        AND zr.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
    )`);
  } else if (filters.healthCenterId && filters.healthCenterId !== "all") {
    conditions.push(`EXISTS (
      SELECT 1 FROM zbm_rpst zr
      WHERE zr.chwpart = pt.chwpart
        AND zr.amppart = pt.amppart
        AND zr.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
        AND CAST(zr.rpst_id AS CHAR) = ?
    )`);
    params.push(filters.healthCenterId);
  }

  const effectiveStatus = config?.lockedStatus ?? filters.status;
  if (effectiveStatus === "alive") conditions.push("COALESCE(pt.death, '') <> 'Y'");
  if (effectiveStatus === "deceased") conditions.push("pt.death = 'Y'");

  return {
    whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}

export async function getRegistryHealthCenters(
  operationPrefix = "registry",
): Promise<RegistryHealthCenterOption[]> {
  "use cache";
  cacheLife("hours");

  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<
      (RowDataPacket & { id: string; name: string })[]
    >(
      `SELECT CAST(zn.rpst_id AS CHAR) AS id, TRIM(zn.rpst_name) AS name
      FROM zbm_rpst_name zn
      WHERE NULLIF(TRIM(zn.rpst_name), '') IS NOT NULL
      ORDER BY zn.rpst_id, name`,
    );
    return rows.map(({ id, name }) => ({ id, name }));
  }, `${operationPrefix}.health-centers`);
}

export async function getRegistryCountsByHealthCenter(
  config: ClinicalRegistryQueryConfig,
  filters: Pick<
    RegistryFilters,
    "startDate" | "endDate" | "term" | "status" | "healthCenterId"
  >,
): Promise<RegistryHealthCenterCount[]> {
  const { whereClause, params } = buildPatientConditions(filters, config);

  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<
      (RowDataPacket & { id: string; name: string; count: number | string })[]
    >(
      `SELECT
        COALESCE(CAST(zn.rpst_id AS CHAR), '') AS id,
        COALESCE(NULLIF(TRIM(zn.rpst_name), ''), 'นอกเขตบริการ') AS name,
        COUNT(DISTINCT matched.hn) AS count
      FROM (
        SELECT DISTINCT ov.hn
        FROM vn_stat ov
        WHERE ov.vstdate BETWEEN ? AND ?
          AND ${config.diagnosisSql}
      ) matched
      JOIN patient pt ON pt.hn = matched.hn
      LEFT JOIN zbm_rpst zr
        ON zr.chwpart = pt.chwpart
        AND zr.amppart = pt.amppart
        AND zr.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
      LEFT JOIN zbm_rpst_name zn ON zn.rpst_id = zr.rpst_id
      ${whereClause}
      GROUP BY
        COALESCE(CAST(zn.rpst_id AS CHAR), ''),
        COALESCE(NULLIF(TRIM(zn.rpst_name), ''), 'นอกเขตบริการ')
      ORDER BY count DESC, name ASC`,
      [filters.startDate, filters.endDate, ...params],
    );

    return rows.map(({ id, name, count }) => ({
      id,
      name,
      count: Number(count),
    }));
  }, `${config.id}.counts-by-rpst`);
}

export async function getRegistryPatientCounts(
  config: ClinicalRegistryQueryConfig,
  { startDate, endDate }: SearchDates,
) {
  return readHosxp(async (connection) => {
    const [[counts]] = await connection.execute<
      (RowDataPacket & {
        totalPatients: number | string;
        returningPatients: number | string;
      })[]
    >(
      `SELECT COUNT(*) AS totalPatients,
        COALESCE(SUM(EXISTS (
          SELECT 1 FROM vn_stat ov
          WHERE ov.hn = currentPatients.hn AND ov.vstdate < ? AND ${config.diagnosisSql}
        )), 0) AS returningPatients
      FROM (
        SELECT DISTINCT ov.hn FROM vn_stat ov
        WHERE ov.vstdate BETWEEN ? AND ? AND ${config.diagnosisSql}
      ) currentPatients
      JOIN patient pt ON pt.hn = currentPatients.hn
      ${
        config.lockedStatus === "deceased"
          ? "WHERE pt.death = 'Y'"
          : config.lockedStatus === "alive"
            ? "WHERE COALESCE(pt.death, '') <> 'Y'"
            : ""
      }`,
      [startDate, startDate, endDate],
    );
    const returningPatients = Number(counts.returningPatients);
    return {
      newPatients: Number(counts.totalPatients) - returningPatients,
      returningPatients,
    };
  }, `${config.id}.report-patients`);
}

export async function searchRegistryPatients(
  config: ClinicalRegistryQueryConfig,
  filters: RegistryFilters,
  page: number,
) {
  const dates = [filters.startDate, filters.endDate];
  const { whereClause, params } = buildPatientConditions(filters, config);
  const communityServiceTypes = getCommunityServiceSql(config);
  const selectZ718 = config.includeZ718 ? ", matched.hasZ718" : "";
  const candidateZ718 = config.includeZ718
    ? `, MAX('Z718' IN (${diagnosisColumns})) AS hasZ718`
    : "";
  const matchedZ718 = config.includeZ718 ? ", candidates.hasZ718" : "";

  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<PatientRow[]>(
      `SELECT matched.hn,
        ${patientFullName} AS fullName,
        ${patientPhone} AS phone,
        matched.lastVisit${selectZ718},
        (
          SELECT ov.pdx
          FROM vn_stat ov
          WHERE ov.hn = matched.hn
            AND ov.vstdate = matched.lastVisit
            AND ${config.diagnosisSql}
          ORDER BY ov.vn DESC
          LIMIT 1
        ) AS pdx,
        NULLIF(TRIM(pp.name), '') AS pttypeName,
        NULLIF(TRIM(CONCAT_WS(' ',
          NULLIF(TRIM(pt.addrpart), ''),
          IF(NULLIF(TRIM(pt.moopart), '') IS NOT NULL, CONCAT('หมู่ ', TRIM(pt.moopart)), NULL),
          ${patientArea}
        )), '') AS address,
        ${patientArea} AS area,
        ${patientHealthCenter} AS healthCenter,
        (COALESCE(pt.death, '') = 'Y') AS deceased,
        EXISTS (
          SELECT 1
          FROM vn_stat ov
          JOIN ovst_community_service oc ON oc.vn = ov.vn AND ${communityServiceTypes}
          WHERE ov.hn = matched.hn
            AND ov.vstdate BETWEEN ? AND ?
            AND ${config.diagnosisSql}
        ) AS hasCommunityService,
        (
          SELECT COUNT(DISTINCT ov.vn)
          FROM vn_stat ov
          JOIN ovst_community_service oc ON oc.vn = ov.vn AND ${communityServiceTypes}
          WHERE ov.hn = matched.hn
        ) AS homeVisitCount,
        (
          SELECT MAX(COALESCE(DATE(oc.entry_datetime), ov.vstdate))
          FROM vn_stat ov
          JOIN ovst_community_service oc ON oc.vn = ov.vn AND ${communityServiceTypes}
          WHERE ov.hn = matched.hn
        ) AS lastHomeVisit
      FROM (
        SELECT candidates.hn, candidates.lastVisit${matchedZ718}
        FROM (
          SELECT ov.hn, MAX(ov.vstdate) AS lastVisit${candidateZ718}
          FROM vn_stat ov
          WHERE ov.vstdate BETWEEN ? AND ?
            AND ${config.diagnosisSql}
          GROUP BY ov.hn
        ) candidates
        JOIN patient pt ON pt.hn = candidates.hn
        ${whereClause}
        ORDER BY candidates.lastVisit DESC, candidates.hn
        LIMIT ? OFFSET ?
      ) matched
      JOIN patient pt ON pt.hn = matched.hn
      LEFT JOIN pttype pp ON pp.pttype = pt.pttype
      ORDER BY matched.lastVisit DESC, matched.hn`,
      [
        ...dates,
        ...dates,
        ...params,
        registrySearchPageSize + 1,
        (page - 1) * registrySearchPageSize,
      ],
    );

    return {
      patients: rows
        .slice(0, registrySearchPageSize)
        .map(({ deceased, hasCommunityService, homeVisitCount, hasZ718, lastHomeVisit, ...patient }) => ({
          ...patient,
          lastHomeVisit:
            lastHomeVisit instanceof Date
              ? lastHomeVisit.toISOString().slice(0, 10)
              : lastHomeVisit
                ? String(lastHomeVisit).slice(0, 10)
                : null,
          ...(config.includeZ718 ? { hasZ718: Number(hasZ718) === 1 } : {}),
          deceased: Number(deceased) === 1,
          hasCommunityService: Number(hasCommunityService) === 1,
          homeVisitCount: Number(homeVisitCount),
        })),
      hasNextPage: rows.length > registrySearchPageSize,
    };
  }, `${config.id}.search`);
}

function recordedPainScore(history: string | null) {
  return history?.match(/\bPS\s*[:=]?\s*(10|[0-9])\s*\/\s*10\b/i)?.[1] ?? null;
}

function recordedScores(history: string | null): PalliativeHomeVisit["scores"] {
  const note = history ?? "";
  const pps = note.match(/\bPPS\s*[:=]?\s*(100|[1-9]0|0)\s*%/i)?.[1];
  const ps = recordedPainScore(history);

  return {
    pps: pps === undefined ? null : `${pps}%`,
    ps: ps === null ? null : `${ps}/10`,
    bed: note.match(/เตียง\s*[:=]?\s*([1-4])(?!\d)/u)?.[1] ?? null,
    bi: note.match(/\bBI\s*[:=]?\s*(100|\d{1,2})(?![\d.])/i)?.[1] ?? null,
  };
}

function formatVitalNumber(value: number | string | null | undefined, unit: string) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return `${Math.round(num)} ${unit}`;
}

function formatBloodPressure(
  bps: number | string | null | undefined,
  bpd: number | string | null | undefined,
) {
  const sys = Number(bps);
  const dia = Number(bpd);
  if (!Number.isFinite(sys) || !Number.isFinite(dia) || sys <= 0 || dia <= 0) {
    return null;
  }
  return `${Math.round(sys)}/${Math.round(dia)} mmHg`;
}

export async function getRegistryHomeVisits(
  config: ClinicalRegistryQueryConfig,
  hn: string,
  searchDates: Pick<RegistryFilters, "startDate" | "endDate">,
  filter: HomeVisitFilter,
  page: number,
) {
  const communityServiceTypes = getCommunityServiceSql(config);
  const familyDiagnoses =
    filter === "family"
      ? `AND ${config.diagnosisSql} AND 'Z718' IN (${diagnosisColumns})`
      : "";
  const vitalsSelect = config.includeVisitVitalsAndMeds
    ? ", os.pulse, os.rr, os.bps, os.bpd"
    : "";

  return readHosxp(async (connection) => {
    const [[patient]] = await connection.execute<
      (RowDataPacket & PalliativePatientProfile)[]
    >(
      `SELECT pt.hn, NULLIF(TRIM(pt.cid), '') AS cid, ${patientFullName} AS fullName,
        ${patientPhone} AS phone,
        NULLIF(CONCAT_WS(' ', NULLIF(TRIM(pt.addrpart), ''),
          CONCAT('หมู่ ', NULLIF(TRIM(pt.moopart), '')), ${patientArea}), '') AS address,
        ${patientHealthCenter} AS healthCenter
      FROM patient pt
      WHERE pt.hn = ? ${
        config.lockedStatus === "deceased"
          ? "AND pt.death = 'Y'"
          : config.lockedStatus === "alive"
            ? "AND COALESCE(pt.death, '') <> 'Y'"
            : ""
      } AND EXISTS (
        SELECT 1 FROM vn_stat ov WHERE ov.hn = pt.hn
          AND ov.vstdate BETWEEN ? AND ? AND ${config.diagnosisSql}
      ) LIMIT 1`,
      [hn, searchDates.startDate, searchDates.endDate],
    );
    if (!patient) return null;

    const [notes] = await connection.execute<(RowDataPacket & HomeVisitNote)[]>(
      `SELECT visit.vn, visit.visitDate, os.cc AS chiefComplaint, os.hpi AS history${vitalsSelect},
        (SELECT dt.name FROM ovst_community_service oc
          JOIN doctor dt ON dt.code = oc.doctor
          WHERE oc.vn = visit.vn AND ${communityServiceTypes}
          ORDER BY oc.entry_datetime DESC, dt.code LIMIT 1) AS staffName
      FROM (
        SELECT ov.vn, COALESCE(DATE(MAX(oc.entry_datetime)), ov.vstdate) AS visitDate
        FROM vn_stat ov
        JOIN ovst_community_service oc ON oc.vn = ov.vn AND ${communityServiceTypes}
        WHERE ov.hn = ? ${familyDiagnoses}
        GROUP BY ov.vn, ov.vstdate
        ORDER BY visitDate DESC, ov.vn DESC
        LIMIT ? OFFSET ?
      ) visit
      LEFT JOIN opdscreen os ON os.vn = visit.vn AND os.hn = ?
      ORDER BY visit.visitDate DESC, visit.vn DESC`,
      [hn, registryHomeVisitPageSize + 1, (page - 1) * registryHomeVisitPageSize, hn],
    );

    const pageNotes = notes.slice(0, registryHomeVisitPageSize);
    const activitiesByVisit = new Map<string, string[]>();
    const medicationsByVisit = new Map<
      string,
      { name: string; usage: string | null }[]
    >();

    if (pageNotes.length) {
      const vnPlaceholders = pageNotes.map(() => "?").join(", ");
      const vnParams = pageNotes.map(({ vn }) => vn);

      const [activities] = await connection.execute<
        (RowDataPacket & { vn: string; name: string })[]
      >(
        `SELECT DISTINCT oc.vn, TRIM(ot.ovst_community_service_type_name) AS name
        FROM ovst_community_service oc
        JOIN ovst_community_service_type ot
          ON ot.ovst_community_service_type_id = oc.ovst_community_service_type_id
        WHERE oc.vn IN (${vnPlaceholders})
          AND NULLIF(TRIM(ot.ovst_community_service_type_name), '') IS NOT NULL
        ORDER BY oc.vn, name`,
        vnParams,
      );
      for (const { vn, name } of activities) {
        const visitActivities = activitiesByVisit.get(vn);
        if (visitActivities) visitActivities.push(name);
        else activitiesByVisit.set(vn, [name]);
      }

      if (config.includeVisitVitalsAndMeds) {
        const [meds] = await connection.execute<
          (RowDataPacket & {
            vn: string;
            name: string;
            usageText: string | null;
          })[]
        >(
          `SELECT ott.vn,
            TRIM(CONCAT_WS(' ', NULLIF(TRIM(s.name), ''), NULLIF(TRIM(s.strength), ''), NULLIF(TRIM(s.units), ''))) AS name,
            COALESCE(NULLIF(TRIM(u.name1), ''), NULLIF(TRIM(d.name1), '')) AS usageText
          FROM opitemrece ott
          JOIN s_drugitems s ON s.icode = ott.icode
          LEFT JOIN sp_use u ON u.sp_use = ott.sp_use
          LEFT JOIN drugusage d ON d.drugusage = ott.drugusage
          WHERE ott.vn IN (${vnPlaceholders})
            AND NULLIF(TRIM(s.name), '') IS NOT NULL
          ORDER BY ott.vn, ott.item_no`,
          vnParams,
        );
        for (const { vn, name, usageText } of meds) {
          const visitMeds = medicationsByVisit.get(vn);
          const item = { name, usage: usageText };
          if (visitMeds) visitMeds.push(item);
          else medicationsByVisit.set(vn, [item]);
        }
      }
    }

    const response = {
      patient: { ...patient } as PalliativePatientProfile,
      visits: pageNotes.map((note): PalliativeHomeVisit => ({
        vn: note.vn,
        visitDate: note.visitDate,
        staffName: note.staffName,
        chiefComplaint: note.chiefComplaint,
        history: note.history,
        scores: recordedScores(note.history),
        ...(config.includeVisitVitalsAndMeds
          ? {
              vitals: {
                pulse: formatVitalNumber(note.pulse, "/min"),
                rr: formatVitalNumber(note.rr, "/min"),
                bp: formatBloodPressure(note.bps, note.bpd),
              },
              medications: medicationsByVisit.get(note.vn) ?? [],
            }
          : {}),
        activities: activitiesByVisit.get(note.vn) ?? [],
      })),
      hasNextPage: notes.length > registryHomeVisitPageSize,
    };

    if (page === 1) {
      void logDataAccess({
        action: "home_visit_view",
        resource: config.id,
        targetHn: response.patient.hn,
        targetLabel: response.patient.fullName,
        detail: `ดูประวัติเยี่ยมบ้านทะเบียน ${config.id} (${filter === "family" ? "Z718" : "ทั้งหมด"})`,
      });
    }

    return response;
  }, `${config.id}.home-visits`);
}
