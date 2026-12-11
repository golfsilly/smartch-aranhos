import "server-only";

import { getBangkokDate } from "@/lib/dates";
import { readHosxp } from "@/lib/hosxp/read";
import type { RowDataPacket } from "mysql2/promise";
import type {
  ActionPriority,
  ActionQueueHealthCenterBucket,
  MissedAppointmentData,
  MissedAppointmentFilters,
  MissedAppointmentRow,
  OverdueHomeVisitData,
  OverdueHomeVisitRow,
  OverdueRegistryKey,
  OverdueVisitFilters,
} from "./types";

type TableColumnRow = RowDataPacket & { Field: string };

type OverdueRawRow = RowDataPacket & {
  hn: string;
  fullName: string | null;
  age: number | string | null;
  phone: string | null;
  healthCenter: string | null;
  area: string | null;
  lastVisit: string | Date | null;
  pdx: string | null;
  homeVisitCount: number | string;
  lastHomeVisitDate: string | Date | null;
  daysSinceLastHomeVisit: number | string | null;
};

type PainNoteRow = RowDataPacket & {
  hn: string;
  hpi: string | null;
};

type OappRawRow = RowDataPacket & {
  hn: string;
  fullName: string | null;
  age: number | string | null;
  phone: string | null;
  healthCenter: string | null;
  nextDate: string | Date | null;
  nextTime: string | null;
  daysOverdue: number | string;
  clinicName: string | null;
  doctorName: string | null;
  appCause: string | null;
  note: string | null;
  contactPoint: string | null;
  recentPdx: string | null;
};

const DIAGNOSIS_COLS = "ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5";

const REGISTRY_SQL_CONFIG: Record<
  OverdueRegistryKey,
  {
    diagnosisSql: string;
    communityServiceSql: string;
    checkPainScore: boolean;
  }
> = {
  palliative: {
    diagnosisSql: `'Z515' IN (${DIAGNOSIS_COLS})`,
    communityServiceSql: "oc.ovst_community_service_type_id BETWEEN 1 AND 103",
    checkPainScore: true,
  },
  cancer: {
    diagnosisSql:
      "(ov.pdx LIKE 'C%' OR ov.dx0 LIKE 'C%' OR ov.dx1 LIKE 'C%' OR ov.dx2 LIKE 'C%' OR ov.dx3 LIKE 'C%' OR ov.dx4 LIKE 'C%' OR ov.dx5 LIKE 'C%')",
    communityServiceSql: "oc.ovst_community_service_type_id BETWEEN 1 AND 103",
    checkPainScore: true,
  },
  stroke: {
    diagnosisSql: "(ov.pdx >= 'I60' AND ov.pdx < 'I70')",
    communityServiceSql: "oc.ovst_community_service_type_id BETWEEN 1 AND 103",
    checkPainScore: false,
  },
  psychiatry: {
    diagnosisSql: "(ov.pdx >= 'F00' AND ov.pdx < 'F99')",
    communityServiceSql: "oc.ovst_community_service_type_id = 18",
    checkPainScore: false,
  },
  ckd: {
    diagnosisSql: "ov.pdx = 'N185'",
    communityServiceSql: "oc.ovst_community_service_type_id BETWEEN 1 AND 103",
    checkPainScore: false,
  },
  copd: {
    diagnosisSql: "ov.pdx LIKE 'J44%'",
    communityServiceSql: "oc.ovst_community_service_type_id BETWEEN 1 AND 103",
    checkPainScore: false,
  },
  ami_acs: {
    diagnosisSql:
      "((ov.pdx >= 'I20' AND ov.pdx < 'I29') OR (ov.pdx >= 'I30' AND ov.pdx < 'I53'))",
    communityServiceSql: "oc.ovst_community_service_type_id BETWEEN 1 AND 103",
    checkPainScore: false,
  },
};

const ALL_REGISTRIES_EXIST_SQL = `EXISTS (
  SELECT 1 FROM vn_stat ov
  WHERE ov.hn = oa.hn
    AND ov.vstdate >= DATE_SUB(CURDATE(), INTERVAL 365 DAY)
    AND (
      'Z515' IN (${DIAGNOSIS_COLS})
      OR ov.pdx LIKE 'C%'
      OR (ov.pdx >= 'I60' AND ov.pdx < 'I70')
      OR (ov.pdx >= 'I20' AND ov.pdx < 'I29')
      OR (ov.pdx >= 'I30' AND ov.pdx < 'I53')
      OR ov.pdx LIKE 'J44%'
      OR ov.pdx = 'N185'
      OR (ov.pdx >= 'F00' AND ov.pdx < 'F99')
    )
)`;

function toIsoDate(value: string | Date | null): string {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date && Number.isFinite(value.valueOf())) {
    return getBangkokDate(value);
  }
  return "";
}

function subtractDaysFromToday(days: number): string {
  const today = getBangkokDate(new Date());
  const base = new Date(`${today}T00:00:00Z`);
  return new Date(base.getTime() - days * 86_400_000).toISOString().slice(0, 10);
}

function extractPainScore(history: string | null): number | null {
  const match = history?.match(/\bPS\s*[:=]?\s*(10|[0-9])\s*\/\s*10\b/i)?.[1];
  if (match === undefined) return null;
  const num = Number(match);
  return Number.isFinite(num) ? num : null;
}

function classifyRegistryHintFromPdx(pdx: string | null): string | null {
  const code = (pdx ?? "").trim().toUpperCase();
  if (!code) return null;
  if (code === "Z515") return "Palliative (Z515)";
  if (code.startsWith("C")) return `มะเร็ง (${code})`;
  if (code >= "I60" && code < "I70") return `Stroke (${code})`;
  if ((code >= "I20" && code < "I29") || (code >= "I30" && code < "I53")) {
    return `หัวใจ (${code})`;
  }
  if (code.startsWith("J44")) return `COPD (${code})`;
  if (code === "N185") return "CKD (N185)";
  if (code >= "F00" && code < "F99") return `จิตเวช (${code})`;
  return code;
}

function buildHealthCenterBuckets(
  items: { healthCenter: string; priority: ActionPriority }[],
): ActionQueueHealthCenterBucket[] {
  const map = new Map<string, ActionQueueHealthCenterBucket>();
  for (const item of items) {
    const bucket = map.get(item.healthCenter) ?? {
      name: item.healthCenter,
      critical: 0,
      high: 0,
      medium: 0,
      total: 0,
    };
    bucket[item.priority] += 1;
    bucket.total += 1;
    map.set(item.healthCenter, bucket);
  }
  return Array.from(map.values()).sort(
    (a, b) => b.critical - a.critical || b.total - a.total,
  );
}

let oappColumnsCache: Promise<Set<string>> | null = null;

async function getOappColumns(): Promise<Set<string>> {
  if (!oappColumnsCache) {
    oappColumnsCache = readHosxp(async (connection) => {
      const [rows] = await connection.execute<TableColumnRow[]>(
        `SELECT COLUMN_NAME AS Field
         FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE()
           AND TABLE_NAME = 'oapp'`,
      );
      return new Set(rows.map((r) => r.Field.toLowerCase()));
    }, "action-queue.oapp-columns");
  }
  try {
    return await oappColumnsCache;
  } catch (err) {
    oappColumnsCache = null;
    throw err;
  }
}

export async function getOverdueHomeVisits(
  filters: OverdueVisitFilters,
): Promise<OverdueHomeVisitData> {
  const config = REGISTRY_SQL_CONFIG[filters.registry];
  const startDate = subtractDaysFromToday(filters.lookbackDays);
  const today = getBangkokDate(new Date());

  const params: (string | number)[] = [startDate, today];
  let hcClause = "";
  if (filters.healthCenterId && filters.healthCenterId !== "all") {
    hcClause = `AND EXISTS (
      SELECT 1 FROM zbm_rpst zr
      WHERE zr.chwpart = pt.chwpart
        AND zr.amppart = pt.amppart
        AND zr.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
        AND CAST(zr.rpst_id AS CHAR) = ?
    )`;
    params.push(filters.healthCenterId);
  }

  const rawRows = await readHosxp(async (connection) => {
    const [rows] = await connection.execute<OverdueRawRow[]>(
      `SELECT
        agg.hn,
        CONCAT_WS(' ', CONCAT_WS('', pt.pname, pt.fname), pt.lname) AS fullName,
        TIMESTAMPDIFF(YEAR, pt.birthday, CURDATE()) AS age,
        COALESCE(
          NULLIF(NULLIF(TRIM(pt.hometel), ''), '-'),
          NULLIF(NULLIF(TRIM(pt.informtel), ''), '-')
        ) AS phone,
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
        (
          SELECT th.full_name
          FROM thaiaddress th
          WHERE th.addressid = CONCAT(pt.chwpart, pt.amppart, pt.tmbpart)
          ORDER BY th.full_name
          LIMIT 1
        ) AS area,
        agg.lastVisit,
        (
          SELECT vn2.pdx
          FROM vn_stat vn2
          WHERE vn2.hn = agg.hn AND vn2.vstdate = agg.lastVisit
          ORDER BY vn2.vn DESC
          LIMIT 1
        ) AS pdx,
        COALESCE(hv.visitCount, 0) AS homeVisitCount,
        hv.lastHomeVisitDate,
        CASE
          WHEN hv.lastHomeVisitDate IS NULL THEN NULL
          ELSE DATEDIFF(CURDATE(), hv.lastHomeVisitDate)
        END AS daysSinceLastHomeVisit
      FROM (
        SELECT ov.hn, MAX(ov.vstdate) AS lastVisit
        FROM vn_stat ov
        WHERE ov.vstdate BETWEEN ? AND ?
          AND ${config.diagnosisSql}
        GROUP BY ov.hn
      ) agg
      JOIN patient pt ON pt.hn = agg.hn
      LEFT JOIN (
        SELECT
          vn.hn,
          COUNT(DISTINCT oc.vn) AS visitCount,
          MAX(COALESCE(DATE(oc.entry_datetime), vn.vstdate)) AS lastHomeVisitDate
        FROM ovst_community_service oc
        INNER JOIN vn_stat vn ON vn.vn = oc.vn
        WHERE ${config.communityServiceSql}
        GROUP BY vn.hn
      ) hv ON hv.hn = agg.hn
      WHERE COALESCE(pt.death, '') <> 'Y'
        ${hcClause}
      ORDER BY agg.lastVisit DESC
      LIMIT 800`,
      params,
    );
    return rows;
  }, `action-queue.overdue.${filters.registry}`);

  // Optional pain score enrichment for Palliative & Cancer
  const painByHn = new Map<string, number>();
  if (config.checkPainScore && rawRows.length > 0) {
    const hns = rawRows.map((r) => String(r.hn).trim()).slice(0, 500);
    try {
      await readHosxp(async (connection) => {
        const placeholders = hns.map(() => "?").join(", ");
        const [notes] = await connection.execute<PainNoteRow[]>(
          `SELECT os.hn, os.hpi
           FROM opdscreen os
           WHERE os.hn IN (${placeholders})
             AND os.vstdate >= ?
             AND os.hpi IS NOT NULL
             AND os.hpi LIKE '%PS%'
           ORDER BY os.vstdate DESC, os.vn DESC`,
          [...hns, startDate],
        );
        for (const note of notes) {
          const hn = String(note.hn).trim();
          if (painByHn.has(hn)) continue; // keep most recent recorded PS
          const score = extractPainScore(note.hpi);
          if (score !== null) painByHn.set(hn, score);
        }
      }, `action-queue.pain.${filters.registry}`);
    } catch {
      // Non-fatal
    }
  }

  const actionableRows: OverdueHomeVisitRow[] = [];
  let criticalCount = 0;
  let neverVisitedCount = 0;
  let highPainCount = 0;
  let withPhoneCount = 0;

  for (const raw of rawRows) {
    const hn = String(raw.hn).trim();
    const homeVisitCount = Number(raw.homeVisitCount) || 0;
    const daysSince =
      raw.daysSinceLastHomeVisit === null ||
      raw.daysSinceLastHomeVisit === undefined
        ? null
        : Math.max(0, Number(raw.daysSinceLastHomeVisit));
    const latestPainScore = painByHn.get(hn) ?? null;

    const isHighPain = latestPainScore !== null && latestPainScore >= 7;
    const isNeverVisited = homeVisitCount === 0 || daysSince === null;
    const isOverdue = daysSince !== null && daysSince >= filters.overdueDays;

    // Only keep patients needing follow-up action
    if (!isHighPain && !isNeverVisited && !isOverdue) {
      continue;
    }

    let priority: ActionPriority = "medium";
    let priorityLabel = "ถึงกำหนดเยี่ยมซ้ำ";
    const reasons: string[] = [];

    if (isHighPain) {
      reasons.push(`Pain Score ${latestPainScore}/10`);
    }
    if (isNeverVisited) {
      reasons.push("ยังไม่เคยเยี่ยมบ้าน");
    } else if (daysSince !== null) {
      reasons.push(`ขาดเยี่ยม ${daysSince} วัน`);
    }

    if (
      isHighPain ||
      (filters.registry === "palliative" &&
        (isNeverVisited || (daysSince !== null && daysSince >= 60))) ||
      (daysSince !== null && daysSince >= 90)
    ) {
      priority = "critical";
      priorityLabel = isHighPain
        ? `เร่งด่วนมาก (Pain ${latestPainScore}/10)`
        : "เร่งด่วนมาก";
      criticalCount += 1;
    } else if (isNeverVisited || (daysSince !== null && daysSince >= 60)) {
      priority = "high";
      priorityLabel = isNeverVisited ? "ยังไม่เคยเยี่ยมบ้าน" : "ควรติดตามเร่งด่วน";
    }

    if (isNeverVisited) neverVisitedCount += 1;
    if (isHighPain) highPainCount += 1;
    const phone = raw.phone?.trim() || null;
    if (phone) withPhoneCount += 1;

    const ageNum =
      raw.age === null || raw.age === undefined ? null : Number(raw.age);

    actionableRows.push({
      hn,
      fullName: raw.fullName?.trim() || "ไม่ระบุชื่อ",
      age: ageNum !== null && Number.isFinite(ageNum) ? ageNum : null,
      phone,
      healthCenter: raw.healthCenter?.trim() || "นอกเขตบริการ",
      area: raw.area?.trim() || null,
      lastVisit: toIsoDate(raw.lastVisit),
      pdx: raw.pdx?.trim() || null,
      homeVisitCount,
      lastHomeVisitDate: toIsoDate(raw.lastHomeVisitDate) || null,
      daysSinceLastHomeVisit: daysSince,
      latestPainScore,
      priority,
      priorityLabel,
      reasonText: reasons.join(" · "),
    });
  }

  const rank: Record<ActionPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
  };
  actionableRows.sort((a, b) => {
    const pDiff = rank[a.priority] - rank[b.priority];
    if (pDiff !== 0) return pDiff;
    const painDiff = (b.latestPainScore ?? -1) - (a.latestPainScore ?? -1);
    if (painDiff !== 0) return painDiff;
    return (b.daysSinceLastHomeVisit ?? 9999) - (a.daysSinceLastHomeVisit ?? 9999);
  });

  return {
    filters,
    totalOverdue: actionableRows.length,
    criticalCount,
    neverVisitedCount,
    highPainCount,
    withPhoneCount,
    byHealthCenter: buildHealthCenterBuckets(actionableRows),
    rows: actionableRows,
  };
}

export async function getMissedAppointments(
  filters: MissedAppointmentFilters,
): Promise<MissedAppointmentData> {
  const columns = await getOappColumns();
  const startDate = subtractDaysFromToday(filters.lookbackDays);
  const yesterday = subtractDaysFromToday(1);

  const hasNextTime = columns.has("nexttime");
  const hasClinic = columns.has("clinic");
  const hasDoctor = columns.has("doctor");
  const hasAppCause = columns.has("app_cause");
  const hasNote = columns.has("note");
  const hasContactPoint = columns.has("contact_point");

  const selectNextTime = hasNextTime ? "oa.nexttime" : "NULL";
  const selectClinic = hasClinic
    ? "COALESCE(NULLIF(TRIM(cl.name), ''), oa.clinic)"
    : "NULL";
  const joinClinic = hasClinic ? "LEFT JOIN clinic cl ON cl.clinic = oa.clinic" : "";
  const selectDoctor = hasDoctor
    ? "COALESCE(NULLIF(TRIM(dt.name), ''), oa.doctor)"
    : "NULL";
  const joinDoctor = hasDoctor ? "LEFT JOIN doctor dt ON dt.code = oa.doctor" : "";
  const selectAppCause = hasAppCause ? "oa.app_cause" : "NULL";
  const selectNote = hasNote ? "oa.note" : "NULL";
  const selectContact = hasContactPoint ? "oa.contact_point" : "NULL";

  const params: string[] = [startDate, yesterday];
  let hcClause = "";
  if (filters.healthCenterId && filters.healthCenterId !== "all") {
    hcClause = `AND EXISTS (
      SELECT 1 FROM zbm_rpst zr
      WHERE zr.chwpart = pt.chwpart
        AND zr.amppart = pt.amppart
        AND zr.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
        AND CAST(zr.rpst_id AS CHAR) = ?
    )`;
    params.push(filters.healthCenterId);
  }

  const scopeClause =
    filters.scope === "registries" ? `AND ${ALL_REGISTRIES_EXIST_SQL}` : "";

  const rawRows = await readHosxp(async (connection) => {
    const [rows] = await connection.execute<OappRawRow[]>(
      `SELECT
        oa.hn,
        CONCAT_WS(' ', CONCAT_WS('', pt.pname, pt.fname), pt.lname) AS fullName,
        TIMESTAMPDIFF(YEAR, pt.birthday, CURDATE()) AS age,
        COALESCE(
          NULLIF(NULLIF(TRIM(pt.hometel), ''), '-'),
          NULLIF(NULLIF(TRIM(pt.informtel), ''), '-')
        ) AS phone,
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
        oa.nextdate AS nextDate,
        ${selectNextTime} AS nextTime,
        DATEDIFF(CURDATE(), oa.nextdate) AS daysOverdue,
        ${selectClinic} AS clinicName,
        ${selectDoctor} AS doctorName,
        ${selectAppCause} AS appCause,
        ${selectNote} AS note,
        ${selectContact} AS contactPoint,
        (
          SELECT vn2.pdx
          FROM vn_stat vn2
          WHERE vn2.hn = oa.hn
          ORDER BY vn2.vstdate DESC, vn2.vn DESC
          LIMIT 1
        ) AS recentPdx
      FROM oapp oa
      JOIN patient pt ON pt.hn = oa.hn
      ${joinClinic}
      ${joinDoctor}
      WHERE oa.nextdate BETWEEN ? AND ?
        AND COALESCE(pt.death, '') <> 'Y'
        AND NOT EXISTS (
          SELECT 1 FROM ovst o
          WHERE o.hn = oa.hn
            AND o.vstdate >= oa.nextdate
            AND o.vstdate <= DATE_ADD(oa.nextdate, INTERVAL 14 DAY)
        )
        ${scopeClause}
        ${hcClause}
      ORDER BY oa.nextdate DESC, oa.hn ASC
      LIMIT 600`,
      params,
    );
    return rows;
  }, "action-queue.oapp-defaulters");

  // Deduplicate by HN keeping most recent missed appointment
  const seenHn = new Set<string>();
  const rows: MissedAppointmentRow[] = [];
  const clinics = new Set<string>();

  let criticalCount = 0;
  let overdueOver14DaysCount = 0;
  let withPhoneCount = 0;

  for (const raw of rawRows) {
    const hn = String(raw.hn).trim();
    if (!hn || seenHn.has(hn)) continue;
    seenHn.add(hn);

    const daysOverdue = Math.max(1, Number(raw.daysOverdue) || 1);
    const registryHint = classifyRegistryHintFromPdx(raw.recentPdx);
    const isHighRiskRegistry = Boolean(
      registryHint &&
        (registryHint.startsWith("Palliative") ||
          registryHint.startsWith("มะเร็ง") ||
          registryHint.startsWith("Stroke")),
    );

    let priority: ActionPriority = "medium";
    let priorityLabel = "เพิ่งขาดนัด (1–6 วัน)";
    if (daysOverdue >= 14 || isHighRiskRegistry) {
      priority = "critical";
      priorityLabel = isHighRiskRegistry
        ? "เร่งด่วนมาก (กลุ่มเสี่ยงสูง)"
        : "ขาดนัดเกิน 14 วัน";
      criticalCount += 1;
    } else if (daysOverdue >= 7) {
      priority = "high";
      priorityLabel = "ควรโทรติดตาม (7–13 วัน)";
    }

    if (daysOverdue >= 14) overdueOver14DaysCount += 1;

    const phone = raw.phone?.trim() || null;
    if (phone) withPhoneCount += 1;

    const clinicName = raw.clinicName?.trim() || "ไม่ระบุคลินิก";
    clinics.add(clinicName);

    const ageNum =
      raw.age === null || raw.age === undefined ? null : Number(raw.age);

    rows.push({
      hn,
      fullName: raw.fullName?.trim() || "ไม่ระบุชื่อ",
      age: ageNum !== null && Number.isFinite(ageNum) ? ageNum : null,
      phone,
      healthCenter: raw.healthCenter?.trim() || "นอกเขตบริการ",
      nextDate: toIsoDate(raw.nextDate),
      nextTime: raw.nextTime?.trim() || null,
      daysOverdue,
      clinicName,
      doctorName: raw.doctorName?.trim() || null,
      appCause: raw.appCause?.trim() || null,
      note: raw.note?.trim() || null,
      contactPoint: raw.contactPoint?.trim() || null,
      registryHint,
      priority,
      priorityLabel,
    });
  }

  const rank: Record<ActionPriority, number> = {
    critical: 0,
    high: 1,
    medium: 2,
  };
  rows.sort((a, b) => {
    const pDiff = rank[a.priority] - rank[b.priority];
    if (pDiff !== 0) return pDiff;
    return b.daysOverdue - a.daysOverdue;
  });

  return {
    filters,
    totalDefaulters: rows.length,
    criticalCount,
    overdueOver14DaysCount,
    withPhoneCount,
    uniqueClinicsCount: clinics.size,
    byHealthCenter: buildHealthCenterBuckets(rows),
    rows,
  };
}
