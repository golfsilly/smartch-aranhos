import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { readHosxp } from "@/lib/hosxp/read";
import type { SearchDates } from "./lib/search-dates";

export type PalliativeFilters = {
  startDate: string;
  endDate: string;
  term: string;
  healthCenterId: string;
  status: "all" | "alive" | "deceased";
};

export type PalliativeHealthCenterOption = {
  id: string;
  name: string;
};

export type PalliativeHealthCenterCount = {
  id: string;
  name: string;
  count: number;
};

export type PalliativePatient = {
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

type PatientRow = RowDataPacket & Omit<PalliativePatient, "deceased" | "hasCommunityService" | "homeVisitCount" | "lastHomeVisit"> & {
  lastHomeVisit: string | Date | null;
  deceased: number;
  hasCommunityService: number;
  homeVisitCount: number | string;
};

export const patientSearchPageSize = 500;
export const homeVisitPageSize = 20;
const diagnosisColumns = "ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5";
const palliativeDiagnosis = `'Z515' IN (${diagnosisColumns})`;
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

export async function getPalliativePatientCounts({ startDate, endDate }: SearchDates) {
  return readHosxp(async (connection) => {
    const [[counts]] = await connection.execute<(RowDataPacket & {
      totalPatients: number | string;
      returningPatients: number | string;
    })[]>(
      `SELECT COUNT(*) AS totalPatients,
        COALESCE(SUM(EXISTS (
          SELECT 1 FROM vn_stat ov
          WHERE ov.hn = currentPatients.hn AND ov.vstdate < ? AND ${palliativeDiagnosis}
        )), 0) AS returningPatients
      FROM (
        SELECT DISTINCT ov.hn FROM vn_stat ov
        WHERE ov.vstdate BETWEEN ? AND ? AND ${palliativeDiagnosis}
      ) currentPatients
      JOIN patient pt ON pt.hn = currentPatients.hn`,
      [startDate, startDate, endDate],
    );
    const returningPatients = Number(counts.returningPatients);
    return { newPatients: Number(counts.totalPatients) - returningPatients, returningPatients };
  }, "palliative.report-patients");
}

function recordedPainScore(history: string | null) {
  return history?.match(/\bPS\s*[:=]?\s*(10|[0-9])\s*\/\s*10\b/i)?.[1] ?? null;
}

export async function getPalliativePainCounts({ startDate, endDate }: SearchDates) {
  return readHosxp(async (connection) => {
    const [notes] = await connection.execute<(RowDataPacket & { hn: string; history: string })[]>(
      `SELECT ov.hn, os.hpi AS history
      FROM vn_stat ov
      JOIN patient pt ON pt.hn = ov.hn
      JOIN opdscreen os ON os.vn = ov.vn AND os.hn = ov.hn
      WHERE ov.vstdate BETWEEN ? AND ? AND ${palliativeDiagnosis}
        AND os.hpi IS NOT NULL`,
      [startDate, endDate],
    );

    const highestScoreByPatient = new Map<string, number>();
    for (const { hn, history } of notes) {
      const score = recordedPainScore(history);
      if (score === null) continue;
      highestScoreByPatient.set(hn, Math.max(highestScoreByPatient.get(hn) ?? 0, Number(score)));
    }

    const counts = Array<number>(11).fill(0);
    for (const score of highestScoreByPatient.values()) counts[score]++;
    return counts;
  }, "palliative.report-pain");
}

function buildPatientConditions(
  filters: Pick<PalliativeFilters, "term" | "healthCenterId" | "status">,
) {
  const term = filters.term.replace(/[=%_]/g, "=$&");
  const params: string[] = [];
  const conditions: string[] = [];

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
    patientFilters: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}

export async function getPalliativeHealthCenters(): Promise<PalliativeHealthCenterOption[]> {
  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<(RowDataPacket & { id: string; name: string })[]>(
      `SELECT CAST(zn.rpst_id AS CHAR) AS id, TRIM(zn.rpst_name) AS name
      FROM zbm_rpst_name zn
      WHERE NULLIF(TRIM(zn.rpst_name), '') IS NOT NULL
      ORDER BY zn.rpst_id, name`,
    );
    return rows.map(({ id, name }) => ({ id, name }));
  }, "palliative.health-centers");
}

export async function getPalliativeCountsByHealthCenter(
  filters: Pick<PalliativeFilters, "startDate" | "endDate" | "term" | "healthCenterId" | "status">,
): Promise<PalliativeHealthCenterCount[]> {
  const { patientFilters, params } = buildPatientConditions(filters);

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
          AND ${palliativeDiagnosis}
      ) matched
      JOIN patient pt ON pt.hn = matched.hn
      LEFT JOIN zbm_rpst zr
        ON zr.chwpart = pt.chwpart
        AND zr.amppart = pt.amppart
        AND zr.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
      LEFT JOIN zbm_rpst_name zn ON zn.rpst_id = zr.rpst_id
      ${patientFilters}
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
  }, "palliative.counts-by-rpst");
}

export async function searchPalliativePatients(filters: PalliativeFilters, page: number) {
  const dates = [filters.startDate, filters.endDate];
  const { patientFilters, params } = buildPatientConditions(filters);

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
            AND ${palliativeDiagnosis}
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
            AND ${palliativeDiagnosis}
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
            AND ${palliativeDiagnosis}
          GROUP BY ov.hn
        ) candidates
        JOIN patient pt ON pt.hn = candidates.hn
        ${patientFilters}
        ORDER BY candidates.lastVisit DESC, candidates.hn
        LIMIT ? OFFSET ?
      ) matched
      JOIN patient pt ON pt.hn = matched.hn
      LEFT JOIN pttype pp ON pp.pttype = pt.pttype
      ORDER BY matched.lastVisit DESC, matched.hn`,
      [...dates, ...dates, ...params, patientSearchPageSize + 1, (page - 1) * patientSearchPageSize],
    );

    return {
      patients: rows.slice(0, patientSearchPageSize).map(({ deceased, hasCommunityService, homeVisitCount, lastHomeVisit, ...patient }) => ({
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
      hasNextPage: rows.length > patientSearchPageSize,
    };
  }, "palliative.search");
}

export type HomeVisitFilter = "all" | "family";

export type PalliativePatientProfile = {
  hn: string;
  cid: string | null;
  fullName: string;
  phone: string | null;
  address: string | null;
  healthCenter: string | null;
};

type HomeVisitNote = {
  vn: string;
  visitDate: string | null;
  staffName: string | null;
  chiefComplaint: string | null;
  history: string | null;
};

export type PalliativeHomeVisit = HomeVisitNote & {
  scores: { pps: string | null; ps: string | null; bed: string | null; bi: string | null };
  vitals?: { pulse: string | null; rr: string | null; bp: string | null };
  medications?: { name: string; usage: string | null }[];
  activities: string[];
};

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

export async function getPalliativeHomeVisits(
  hn: string,
  searchDates: Pick<PalliativeFilters, "startDate" | "endDate">,
  filter: HomeVisitFilter,
  page: number,
) {
  const familyDiagnoses = filter === "family"
    ? `AND ${palliativeDiagnosis} AND 'Z718' IN (${diagnosisColumns})`
    : "";

  return readHosxp(async (connection) => {
    const [[patient]] = await connection.execute<(RowDataPacket & PalliativePatientProfile)[]>(
      `SELECT pt.hn, NULLIF(TRIM(pt.cid), '') AS cid, ${patientFullName} AS fullName,
        ${patientPhone} AS phone,
        NULLIF(CONCAT_WS(' ', NULLIF(TRIM(pt.addrpart), ''),
          CONCAT('หมู่ ', NULLIF(TRIM(pt.moopart), '')), ${patientArea}), '') AS address,
        ${patientHealthCenter} AS healthCenter
      FROM patient pt
      WHERE pt.hn = ? AND EXISTS (
        SELECT 1 FROM vn_stat ov WHERE ov.hn = pt.hn
          AND ov.vstdate BETWEEN ? AND ? AND ${palliativeDiagnosis}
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
      [hn, homeVisitPageSize + 1, (page - 1) * homeVisitPageSize, hn],
    );

    const pageNotes = notes.slice(0, homeVisitPageSize);
    const activitiesByVisit = new Map<string, string[]>();
    if (pageNotes.length) {
      const [activities] = await connection.execute<(RowDataPacket & { vn: string; name: string })[]>(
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
      hasNextPage: notes.length > homeVisitPageSize,
    };
  }, "palliative.home-visits");
}
