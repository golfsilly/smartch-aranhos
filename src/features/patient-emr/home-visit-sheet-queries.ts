import "server-only";

import { getBangkokDate } from "@/lib/dates";
import { readHosxp } from "@/lib/hosxp/read";
import type { RowDataPacket } from "mysql2/promise";
import type { PatientEmrData } from "./model";
import { getPatientEmr } from "./queries";

export type HomeVisitSheetVisit = {
  vn: string;
  visitDate: string;
  staffName: string | null;
  chiefComplaint: string | null;
  history: string | null;
  pps: string | null;
  painScore: string | null;
  bedType: string | null;
  barthelIndex: string | null;
  activities: string[];
};

export type HomeVisitSheetAppointment = {
  nextDate: string;
  nextTime: string | null;
  clinicName: string | null;
  doctorName: string | null;
  appCause: string | null;
};

export type HomeVisitSheetData = {
  emr: PatientEmrData;
  cidFull: string | null;
  healthCenter: string | null;
  pttypeName: string | null;
  informName: string | null;
  informRelation: string | null;
  informPhone: string | null;
  deceased: boolean;
  recentHomeVisits: HomeVisitSheetVisit[];
  upcomingAppointment: HomeVisitSheetAppointment | null;
  printedDate: string;
};

type ExtraPatientRow = RowDataPacket & {
  cid: string | null;
  healthCenter: string | null;
  pttypeName: string | null;
  informName: string | null;
  informRelation: string | null;
  informPhone: string | null;
  deceased: number | string;
};

type VisitRawRow = RowDataPacket & {
  vn: string;
  visitDate: string | Date | null;
  staffName: string | null;
  chiefComplaint: string | null;
  history: string | null;
};

type ActivityRow = RowDataPacket & {
  vn: string;
  name: string;
};

type NextAppRow = RowDataPacket & {
  nextDate: string | Date | null;
  nextTime: string | null;
  clinicName: string | null;
  doctorName: string | null;
  appCause: string | null;
};

function toIsoDate(value: string | Date | null): string {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date && Number.isFinite(value.valueOf())) {
    return getBangkokDate(value);
  }
  return "";
}

function formatThaiCid(raw: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 13) return raw.trim() || null;
  return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12)}`;
}

function parseScores(history: string | null) {
  return {
    pps: history?.match(/\bPPS\s*[:=]?\s*(\d{1,3}\s*%?)/i)?.[1]?.trim() ?? null,
    painScore:
      history?.match(/\bPS\s*[:=]?\s*(10|[0-9])\s*\/\s*10\b/i)?.[1] ?? null,
    bedType:
      history?.match(/เตียง\s*(?:ที่|ประเภท)?\s*[:=]?\s*([1-4])/i)?.[1] ?? null,
    barthelIndex: history?.match(/\bBI\s*[:=]?\s*(\d{1,2})\b/i)?.[1] ?? null,
  };
}

export async function getHomeVisitSheetData(
  rawHn: string,
): Promise<HomeVisitSheetData | null> {
  const hn = rawHn.trim();
  if (!hn || hn.length > 20) return null;

  const emr = await getPatientEmr(hn);
  if (!emr) return null;

  const canonicalHn = emr.patient.hn;

  const [extraInfo, recentHomeVisits, upcomingAppointment] = await Promise.all([
    readHosxp(async (connection) => {
      const [[row]] = await connection.execute<ExtraPatientRow[]>(
        `SELECT
          NULLIF(TRIM(pt.cid), '') AS cid,
          (
            SELECT TRIM(zn.rpst_name)
            FROM zbm_rpst zr
            JOIN zbm_rpst_name zn ON zn.rpst_id = zr.rpst_id
            WHERE zr.chwpart = pt.chwpart
              AND zr.amppart = pt.amppart
              AND zr.tmbpart = pt.tmbpart
              AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
            ORDER BY zr.rpst_id, zn.rpst_name
            LIMIT 1
          ) AS healthCenter,
          NULLIF(TRIM(pp.name), '') AS pttypeName,
          NULLIF(TRIM(pt.informname), '') AS informName,
          NULLIF(TRIM(pt.informrelation), '') AS informRelation,
          NULLIF(NULLIF(TRIM(pt.informtel), ''), '-') AS informPhone,
          CASE WHEN pt.death = 'Y' THEN 1 ELSE 0 END AS deceased
        FROM patient pt
        LEFT JOIN pttype pp ON pp.pttype = pt.pttype
        WHERE pt.hn = ?
        LIMIT 1`,
        [canonicalHn],
      );
      return row ?? null;
    }, "home-visit-sheet.extra").catch(() => null),

    readHosxp(async (connection) => {
      const [notes] = await connection.execute<VisitRawRow[]>(
        `SELECT
          visit.vn,
          visit.visitDate,
          os.cc AS chiefComplaint,
          os.hpi AS history,
          (
            SELECT dt.name
            FROM ovst_community_service oc
            JOIN doctor dt ON dt.code = oc.doctor
            WHERE oc.vn = visit.vn
              AND oc.ovst_community_service_type_id BETWEEN 1 AND 103
            ORDER BY oc.entry_datetime DESC, dt.code
            LIMIT 1
          ) AS staffName
        FROM (
          SELECT ov.vn, COALESCE(DATE(MAX(oc.entry_datetime)), ov.vstdate) AS visitDate
          FROM vn_stat ov
          JOIN ovst_community_service oc
            ON oc.vn = ov.vn AND oc.ovst_community_service_type_id BETWEEN 1 AND 103
          WHERE ov.hn = ?
          GROUP BY ov.vn, ov.vstdate
          ORDER BY visitDate DESC, ov.vn DESC
          LIMIT 3
        ) visit
        LEFT JOIN opdscreen os ON os.vn = visit.vn AND os.hn = ?
        ORDER BY visit.visitDate DESC, visit.vn DESC`,
        [canonicalHn, canonicalHn],
      );

      if (notes.length === 0) return [] as HomeVisitSheetVisit[];

      const vnList = notes.map((n) => n.vn);
      const placeholders = vnList.map(() => "?").join(", ");
      const [activities] = await connection.execute<ActivityRow[]>(
        `SELECT DISTINCT oc.vn, TRIM(ot.ovst_community_service_type_name) AS name
         FROM ovst_community_service oc
         JOIN ovst_community_service_type ot
           ON ot.ovst_community_service_type_id = oc.ovst_community_service_type_id
         WHERE oc.vn IN (${placeholders})
           AND NULLIF(TRIM(ot.ovst_community_service_type_name), '') IS NOT NULL
         ORDER BY oc.vn, name`,
        vnList,
      );

      const actMap = new Map<string, string[]>();
      for (const act of activities) {
        const list = actMap.get(act.vn);
        if (list) list.push(act.name);
        else actMap.set(act.vn, [act.name]);
      }

      return notes.map((note): HomeVisitSheetVisit => {
        const scores = parseScores(note.history);
        return {
          vn: note.vn,
          visitDate: toIsoDate(note.visitDate),
          staffName: note.staffName?.trim() || null,
          chiefComplaint: note.chiefComplaint?.trim() || null,
          history: note.history?.trim() || null,
          ...scores,
          activities: actMap.get(note.vn) ?? [],
        };
      });
    }, "home-visit-sheet.visits").catch(() => [] as HomeVisitSheetVisit[]),

    readHosxp(async (connection) => {
      const [[row]] = await connection.execute<NextAppRow[]>(
        `SELECT
          oa.nextdate AS nextDate,
          oa.nexttime AS nextTime,
          COALESCE(NULLIF(TRIM(cl.name), ''), oa.clinic) AS clinicName,
          COALESCE(NULLIF(TRIM(dt.name), ''), oa.doctor) AS doctorName,
          oa.app_cause AS appCause
        FROM oapp oa
        LEFT JOIN clinic cl ON cl.clinic = oa.clinic
        LEFT JOIN doctor dt ON dt.code = oa.doctor
        WHERE oa.hn = ?
          AND oa.nextdate >= CURDATE()
        ORDER BY oa.nextdate ASC
        LIMIT 1`,
        [canonicalHn],
      );
      if (!row || !row.nextDate) return null;
      return {
        nextDate: toIsoDate(row.nextDate),
        nextTime: row.nextTime?.trim() || null,
        clinicName: row.clinicName?.trim() || null,
        doctorName: row.doctorName?.trim() || null,
        appCause: row.appCause?.trim() || null,
      };
    }, "home-visit-sheet.next-app").catch(() => null),
  ]);

  return {
    emr,
    cidFull: formatThaiCid(extraInfo?.cid ?? null),
    healthCenter: extraInfo?.healthCenter?.trim() || null,
    pttypeName: extraInfo?.pttypeName?.trim() || null,
    informName: extraInfo?.informName?.trim() || null,
    informRelation: extraInfo?.informRelation?.trim() || null,
    informPhone: extraInfo?.informPhone?.trim() || null,
    deceased: Number(extraInfo?.deceased ?? 0) === 1,
    recentHomeVisits,
    upcomingAppointment,
    printedDate: getBangkokDate(new Date()),
  };
}
