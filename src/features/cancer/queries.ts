import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { readHosxp } from "@/lib/hosxp/read";
import type { SearchDates } from "@/features/palliative/lib/search-dates";
import type {
  HomeVisitFilter,
  PalliativeHomeVisit,
  PalliativePatientProfile,
} from "@/features/palliative/queries";

export type CancerFilters = {
  startDate: string;
  endDate: string;
  term: string;
  healthCenterId: string;
  status: "all" | "alive" | "deceased";
};

export type HealthCenterOption = {
  id: string;
  name: string;
};

export type CancerHealthCenterCount = {
  id: string;
  name: string;
  count: number;
};

export type CancerPatient = {
  hn: string;
  fullName: string;
  phone: string | null;
  lastVisit: string;
  lastHomeVisit: string | null;
  pdx: string | null;
  pttypeName: string | null;
  address: string | null;
  area: string | null;
  healthCenter: string | null;
  deceased: boolean;
  hasCommunityService: boolean;
  homeVisitCount: number;
};

type PatientRow = RowDataPacket &
  Omit<CancerPatient, "deceased" | "hasCommunityService" | "homeVisitCount" | "lastHomeVisit"> & {
    lastHomeVisit: string | Date | null;
    deceased: number;
    hasCommunityService: number;
    homeVisitCount: number | string;
  };

type HomeVisitNote = {
  vn: string;
  visitDate: string | null;
  staffName: string | null;
  chiefComplaint: string | null;
  history: string | null;
};

export const cancerSearchPageSize = 500;
export const cancerHomeVisitPageSize = 20;

const diagnosisColumns = "ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5";
const cancerDiagnosis = "ov.pdx LIKE 'C%'";
const communityServiceTypes = "oc.ovst_community_service_type_id BETWEEN 1 AND 103";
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

function buildPatientConditions(
  filters: Pick<CancerFilters, "term" | "status" | "healthCenterId">,
) {
  const term = filters.term.replace(/[=%_]/g, "=$&");
  const conditions: string[] = [];
  const params: string[] = [];

  if (term) {
    conditions.push(`(pt.hn LIKE ? ESCAPE '=' OR CONCAT_WS(' ', pt.fname, pt.lname) LIKE ? ESCAPE '='
      OR ${patientFullName} LIKE ? ESCAPE '=')`);
    params.push(`${term}%`, `%${term}%`, `%${term}%`);
  }

  if (filters.healthCenterId && filters.healthCenterId !== "all") {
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

  if (filters.status === "alive") conditions.push("COALESCE(pt.death, '') <> 'Y'");
  if (filters.status === "deceased") conditions.push("pt.death = 'Y'");

  return {
    whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}

export async function getCancerHealthCenters(): Promise<HealthCenterOption[]> {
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
  }, "cancer.health-centers");
}

export async function getCancerCountsByHealthCenter(
  filters: Pick<CancerFilters, "startDate" | "endDate" | "term" | "status" | "healthCenterId">,
): Promise<CancerHealthCenterCount[]> {
  const { whereClause, params } = buildPatientConditions(filters);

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
          AND ${cancerDiagnosis}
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
  }, "cancer.counts-by-rpst");
}

export async function getCancerPatientCounts({ startDate, endDate }: SearchDates) {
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
          WHERE ov.hn = currentPatients.hn AND ov.vstdate < ? AND ${cancerDiagnosis}
        )), 0) AS returningPatients
      FROM (
        SELECT DISTINCT ov.hn FROM vn_stat ov
        WHERE ov.vstdate BETWEEN ? AND ? AND ${cancerDiagnosis}
      ) currentPatients
      JOIN patient pt ON pt.hn = currentPatients.hn`,
      [startDate, startDate, endDate],
    );
    const returningPatients = Number(counts.returningPatients);
    return {
      newPatients: Number(counts.totalPatients) - returningPatients,
      returningPatients,
    };
  }, "cancer.report-patients");
}

export async function searchCancerPatients(filters: CancerFilters, page: number) {
  const dates = [filters.startDate, filters.endDate];
  const { whereClause, params } = buildPatientConditions(filters);

  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<PatientRow[]>(
      `SELECT matched.hn,
        ${patientFullName} AS fullName,
        ${patientPhone} AS phone,
        matched.lastVisit,
        (
          SELECT ov.pdx
          FROM vn_stat ov
          WHERE ov.hn = matched.hn
            AND ov.vstdate = matched.lastVisit
            AND ${cancerDiagnosis}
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
            AND ${cancerDiagnosis}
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
        SELECT candidates.hn, candidates.lastVisit
        FROM (
          SELECT ov.hn, MAX(ov.vstdate) AS lastVisit
          FROM vn_stat ov
          WHERE ov.vstdate BETWEEN ? AND ?
            AND ${cancerDiagnosis}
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
        cancerSearchPageSize + 1,
        (page - 1) * cancerSearchPageSize,
      ],
    );

    return {
      patients: rows
        .slice(0, cancerSearchPageSize)
        .map(({ deceased, hasCommunityService, homeVisitCount, lastHomeVisit, ...patient }) => ({
          ...patient,
          lastHomeVisit:
            lastHomeVisit instanceof Date
              ? lastHomeVisit.toISOString().slice(0, 10)
              : lastHomeVisit
                ? String(lastHomeVisit).slice(0, 10)
                : null,
          deceased: Number(deceased) === 1,
          hasCommunityService: Number(hasCommunityService) === 1,
          homeVisitCount: Number(homeVisitCount),
        })),
      hasNextPage: rows.length > cancerSearchPageSize,
    };
  }, "cancer.search");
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

export async function getCancerHomeVisits(
  hn: string,
  searchDates: Pick<CancerFilters, "startDate" | "endDate">,
  filter: HomeVisitFilter,
  page: number,
) {
  const familyDiagnoses =
    filter === "family"
      ? `AND ${cancerDiagnosis} AND 'Z718' IN (${diagnosisColumns})`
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
      WHERE pt.hn = ? AND EXISTS (
        SELECT 1 FROM vn_stat ov WHERE ov.hn = pt.hn
          AND ov.vstdate BETWEEN ? AND ? AND ${cancerDiagnosis}
      ) LIMIT 1`,
      [hn, searchDates.startDate, searchDates.endDate],
    );
    if (!patient) return null;

    const [notes] = await connection.execute<(RowDataPacket & HomeVisitNote)[]>(
      `SELECT visit.vn, visit.visitDate, os.cc AS chiefComplaint, os.hpi AS history,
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
      [hn, cancerHomeVisitPageSize + 1, (page - 1) * cancerHomeVisitPageSize, hn],
    );

    const pageNotes = notes.slice(0, cancerHomeVisitPageSize);
    const activitiesByVisit = new Map<string, string[]>();
    if (pageNotes.length) {
      const [activities] = await connection.execute<
        (RowDataPacket & { vn: string; name: string })[]
      >(
        `SELECT DISTINCT oc.vn, TRIM(ot.ovst_community_service_type_name) AS name
        FROM ovst_community_service oc
        JOIN ovst_community_service_type ot
          ON ot.ovst_community_service_type_id = oc.ovst_community_service_type_id
        WHERE oc.vn IN (${pageNotes.map(() => "?").join(", ")})
          AND NULLIF(TRIM(ot.ovst_community_service_type_name), '') IS NOT NULL
        ORDER BY oc.vn, name`,
        pageNotes.map(({ vn }) => vn),
      );
      for (const { vn, name } of activities) {
        const visitActivities = activitiesByVisit.get(vn);
        if (visitActivities) visitActivities.push(name);
        else activitiesByVisit.set(vn, [name]);
      }
    }

    return {
      patient: { ...patient } as PalliativePatientProfile,
      visits: pageNotes.map((note): PalliativeHomeVisit => ({
        ...note,
        scores: recordedScores(note.history),
        activities: activitiesByVisit.get(note.vn) ?? [],
      })),
      hasNextPage: notes.length > cancerHomeVisitPageSize,
    };
  }, "cancer.home-visits");
}
