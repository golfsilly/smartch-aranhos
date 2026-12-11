import "server-only";

import type { RowDataPacket } from "mysql2/promise";
import { cacheLife, cacheTag } from "next/cache";
import { amiQueryConfig } from "@/features/ami/config";
import { ckdQueryConfig } from "@/features/ckd/config";
import { copdQueryConfig } from "@/features/copd/config";
import { psychiatryQueryConfig } from "@/features/psychiatry/config";
import { strokeQueryConfig } from "@/features/stroke/config";
import { readHosxp } from "@/lib/hosxp/read";
import { formatThaiMonthKey } from "./fiscal-year";
import type {
  KpiCohortRow,
  KpiCtSummary,
  KpiDashboardData,
  KpiFilters,
  KpiIndicator,
  KpiIndicatorPatientRow,
  KpiMonthlyPoint,
  KpiRpstRow,
  KpiStatus,
} from "./types";

const diagnosisColumns = "ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5";
const generalHomeVisitSql = "oc.ovst_community_service_type_id BETWEEN 1 AND 103";

const registryDefs = [
  {
    id: "palliative",
    kpiCode: "KPI-01",
    label: "ผู้ป่วยประคับประคอง (Palliative Care)",
    code: "Z515",
    href: "/palliative",
    targetPercent: 80,
    diagnosisSql: `'Z515' IN (${diagnosisColumns})`,
    psychOnly: false,
  },
  {
    id: "cancer",
    kpiCode: "KPI-02",
    label: "ผู้ป่วยโรคมะเร็ง (Cancer Care)",
    code: "C00–C97",
    href: "/cancer",
    targetPercent: 60,
    diagnosisSql: "ov.pdx LIKE 'C%'",
    psychOnly: false,
  },
  {
    id: "stroke",
    kpiCode: "KPI-03",
    label: "ผู้ป่วยโรคหลอดเลือดสมอง (Stroke Care)",
    code: "I60–I69",
    href: "/stroke",
    targetPercent: 70,
    diagnosisSql: strokeQueryConfig.diagnosisSql,
    psychOnly: false,
  },
  {
    id: "ami",
    kpiCode: "KPI-04",
    label: "ผู้ป่วยหัวใจขาดเลือดเฉียบพลัน (AMI Care)",
    code: "I21/I252",
    href: "/ami",
    targetPercent: 70,
    diagnosisSql: amiQueryConfig.diagnosisSql,
    psychOnly: false,
  },
  {
    id: "copd",
    kpiCode: "KPI-05",
    label: "ผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง (COPD Care)",
    code: "J44",
    href: "/copd",
    targetPercent: 60,
    diagnosisSql: copdQueryConfig.diagnosisSql,
    psychOnly: false,
  },
  {
    id: "ckd",
    kpiCode: "KPI-06",
    label: "ผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย (CKD 5)",
    code: "N185",
    href: "/ckd",
    targetPercent: 70,
    diagnosisSql: ckdQueryConfig.diagnosisSql,
    psychOnly: false,
  },
  {
    id: "psychiatry",
    kpiCode: "KPI-07",
    label: "ผู้ป่วยจิตเวช (Psychiatry · บริการ 18)",
    code: "F00–F90",
    href: "/psychiatry",
    targetPercent: 70,
    diagnosisSql: psychiatryQueryConfig.diagnosisSql,
    psychOnly: true,
  },
] as const;

type RegistryId = (typeof registryDefs)[number]["id"];

const anyTargetSql = registryDefs
  .map((item) => `(${item.diagnosisSql})`)
  .join(" OR ");

const palliativeDef = registryDefs[0];

const ctScanIcodeSql =
  "op.icode IN ('3003202','3003205','3003207','3003209','3003210','3003214','3003222','3003224','3003225','3003226','3003228','3003229','3003230','3003614','3003618')";

function buildHealthCenterCondition(healthCenterId: string): {
  sql: string;
  params: string[];
} {
  if (healthCenterId && healthCenterId !== "all" && healthCenterId !== "none") {
    return {
      sql: `AND EXISTS (
        SELECT 1 FROM zbm_rpst zr_f
        WHERE zr_f.chwpart = pt.chwpart
          AND zr_f.amppart = pt.amppart
          AND zr_f.tmbpart = pt.tmbpart
          AND LPAD(TRIM(zr_f.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
          AND CAST(zr_f.rpst_id AS CHAR) = ?
      )`,
      params: [healthCenterId],
    };
  }
  // Default: strictly in-catchment patients only (exclude นอกเขตบริการ from KPI)
  return {
    sql: `AND EXISTS (
      SELECT 1 FROM zbm_rpst zr_f
      WHERE zr_f.chwpart = pt.chwpart
        AND zr_f.amppart = pt.amppart
        AND zr_f.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr_f.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
    )`,
    params: [],
  };
}

function calcRate(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function evaluateStatus(
  rate: number | null,
  targetPercent: number | null,
): KpiStatus {
  if (targetPercent === null || rate === null) return "monitor";
  return rate >= targetPercent ? "pass" : "below";
}

function mapHipdataLabel(code: string | null): string {
  if (code === "UCS") return "บัตรทอง";
  if (code === "OFC" || code === "LGO") return "ข้าราชการ/อปท.";
  if (code === "SSS") return "ประกันสังคม";
  return "อื่นๆ";
}

function recordedPainScore(history: string | null): boolean {
  return Boolean(history?.match(/\bPS\s*[:=]?\s*(10|[0-9])\s*\/\s*10\b/i));
}

type TargetRow = RowDataPacket & {
  hn: string;
  monthKey: string;
  palliative: number | string;
  cancer: number | string;
  stroke: number | string;
  ami: number | string;
  copd: number | string;
  ckd: number | string;
  psychiatry: number | string;
  palliativeFamily: number | string;
  rpstId: string;
  rpstName: string;
};

type HomeVisitRow = RowDataPacket & {
  hn: string;
  monthKey: string;
  visitCount: number | string;
  hasPsychVisit: number | string;
};

type PriorRow = RowDataPacket & {
  hn: string;
  palliative: number | string;
  cancer: number | string;
  stroke: number | string;
  ami: number | string;
  copd: number | string;
  ckd: number | string;
  psychiatry: number | string;
};

type CtRow = RowDataPacket & {
  hipdataCode: string | null;
  items: number | string;
  patients: number | string;
  amount: number | string;
};

const HN_CHUNK_SIZE = 500;

async function fetchPriorReturningSets(
  hns: string[],
  startDate: string,
): Promise<Record<RegistryId, Set<string>>> {
  const returningByRegistry: Record<RegistryId, Set<string>> = {
    palliative: new Set(),
    cancer: new Set(),
    stroke: new Set(),
    ami: new Set(),
    copd: new Set(),
    ckd: new Set(),
    psychiatry: new Set(),
  };

  if (hns.length === 0) return returningByRegistry;

  const chunks: string[][] = [];
  for (let i = 0; i < hns.length; i += HN_CHUNK_SIZE) {
    chunks.push(hns.slice(i, i + HN_CHUNK_SIZE));
  }

  // Run batched IN(...) lookups using vn_stat(hn, vstdate) index — zero correlated subqueries!
  await readHosxp(async (connection) => {
    for (const chunk of chunks) {
      const placeholders = chunk.map(() => "?").join(", ");
      const [rows] = await connection.execute<PriorRow[]>(
        `SELECT
          ov.hn,
          MAX(${registryDefs[0].diagnosisSql}) AS palliative,
          MAX(${registryDefs[1].diagnosisSql}) AS cancer,
          MAX(${registryDefs[2].diagnosisSql}) AS stroke,
          MAX(${registryDefs[3].diagnosisSql}) AS ami,
          MAX(${registryDefs[4].diagnosisSql}) AS copd,
          MAX(${registryDefs[5].diagnosisSql}) AS ckd,
          MAX(${registryDefs[6].diagnosisSql}) AS psychiatry
        FROM vn_stat ov
        WHERE ov.hn IN (${placeholders})
          AND ov.vstdate < ?
          AND (${anyTargetSql})
        GROUP BY ov.hn`,
        [...chunk, startDate],
      );

      for (const row of rows) {
        for (const def of registryDefs) {
          if (Number(row[def.id]) === 1) {
            returningByRegistry[def.id].add(row.hn);
          }
        }
      }
    }
  }, "kpi.prior-returning");

  return returningByRegistry;
}

export async function getKpiDashboardData(
  filters: KpiFilters,
): Promise<KpiDashboardData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("hosxp-kpi");

  const { startDate, endDate, healthCenterId } = filters;
  const hc = buildHealthCenterCondition(healthCenterId);

  // Run all 4 non-correlated base queries IN PARALLEL across the read pool.
  const [targetRows, homeVisitRows, painNotes, ctData] = await Promise.all([
    // 1. Single scan of vn_stat for current period across all 7 registries (ZERO subqueries)
    readHosxp(async (connection) => {
      const [rows] = await connection.execute<TargetRow[]>(
        `SELECT
          ov.hn,
          DATE_FORMAT(ov.vstdate, '%Y-%m') AS monthKey,
          MAX(${registryDefs[0].diagnosisSql}) AS palliative,
          MAX(${registryDefs[1].diagnosisSql}) AS cancer,
          MAX(${registryDefs[2].diagnosisSql}) AS stroke,
          MAX(${registryDefs[3].diagnosisSql}) AS ami,
          MAX(${registryDefs[4].diagnosisSql}) AS copd,
          MAX(${registryDefs[5].diagnosisSql}) AS ckd,
          MAX(${registryDefs[6].diagnosisSql}) AS psychiatry,
          MAX((${palliativeDef.diagnosisSql}) AND 'Z718' IN (${diagnosisColumns})) AS palliativeFamily,
          COALESCE(CAST(MAX(zr.rpst_id) AS CHAR), '') AS rpstId,
          COALESCE(NULLIF(TRIM(MAX(zn.rpst_name)), ''), 'นอกเขตบริการ') AS rpstName
        FROM vn_stat ov
        JOIN patient pt ON pt.hn = ov.hn
        LEFT JOIN zbm_rpst zr
          ON zr.chwpart = pt.chwpart
         AND zr.amppart = pt.amppart
         AND zr.tmbpart = pt.tmbpart
         AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
        LEFT JOIN zbm_rpst_name zn ON zn.rpst_id = zr.rpst_id
        WHERE ov.vstdate BETWEEN ? AND ?
          AND (${anyTargetSql})
          ${hc.sql}
        GROUP BY ov.hn, DATE_FORMAT(ov.vstdate, '%Y-%m')`,
        [startDate, endDate, ...hc.params],
      );
      return rows;
    }, "kpi.targets"),

    // 2. Single lightweight scan of ovst_community_service for current period
    readHosxp(async (connection) => {
      const [rows] = await connection.execute<HomeVisitRow[]>(
        `SELECT
          ov.hn,
          DATE_FORMAT(ov.vstdate, '%Y-%m') AS monthKey,
          COUNT(DISTINCT ov.vn) AS visitCount,
          MAX(oc.ovst_community_service_type_id = 18) AS hasPsychVisit
        FROM ovst_community_service oc
        JOIN vn_stat ov ON ov.vn = oc.vn
        JOIN patient pt ON pt.hn = ov.hn
        WHERE ov.vstdate BETWEEN ? AND ?
          AND ${generalHomeVisitSql}
          ${hc.sql}
        GROUP BY ov.hn, DATE_FORMAT(ov.vstdate, '%Y-%m')`,
        [startDate, endDate, ...hc.params],
      );
      return rows;
    }, "kpi.home-visits"),

    // 3. Pain Score notes for Z515 patients only
    readHosxp(async (connection) => {
      const [rows] = await connection.execute<
        (RowDataPacket & { hn: string; history: string | null })[]
      >(
        `SELECT ov.hn, os.hpi AS history
        FROM vn_stat ov
        JOIN patient pt ON pt.hn = ov.hn
        JOIN opdscreen os ON os.vn = ov.vn AND os.hn = ov.hn
        WHERE ov.vstdate BETWEEN ? AND ?
          AND (${palliativeDef.diagnosisSql})
          AND os.hpi IS NOT NULL
          ${hc.sql}`,
        [startDate, endDate, ...hc.params],
      );
      return rows;
    }, "kpi.pain-score"),

    // 4. CT Scan summary by pttype
    readHosxp(async (connection) => {
      const [rows] = await connection.execute<CtRow[]>(
        `SELECT
          pt.hipdata_code AS hipdataCode,
          COUNT(*) AS items,
          COUNT(DISTINCT op.hn) AS patients,
          COALESCE(ROUND(SUM(op.sum_price), 0), 0) AS amount
        FROM opitemrece op
        LEFT JOIN pttype pt ON pt.pttype = op.pttype
        WHERE ${ctScanIcodeSql}
          AND op.vstdate BETWEEN ? AND ?
        GROUP BY pt.hipdata_code`,
        [startDate, endDate],
      );
      const [[uniqueRow]] = await connection.execute<
        (RowDataPacket & { totalPatients: number | string })[]
      >(
        `SELECT COUNT(DISTINCT op.hn) AS totalPatients
        FROM opitemrece op
        WHERE ${ctScanIcodeSql}
          AND op.vstdate BETWEEN ? AND ?`,
        [startDate, endDate],
      );
      return {
        rows,
        totalPatients: Number(uniqueRow?.totalPatients ?? 0),
      };
    }, "kpi.ct-scan"),
  ]);

  // Index home visits in O(n) memory
  const generalVisitedHns = new Set<string>();
  const psychVisitedHns = new Set<string>();
  const visitedHnMonthSet = new Set<string>();
  const visitsByHn = new Map<string, number>();
  const homeVisitsByMonth = new Map<string, number>();
  let totalHomeVisits = 0;

  for (const row of homeVisitRows) {
    const visits = Number(row.visitCount ?? 0);
    if (visits <= 0) continue;
    generalVisitedHns.add(row.hn);
    if (Number(row.hasPsychVisit) === 1) {
      psychVisitedHns.add(row.hn);
    }
    visitedHnMonthSet.add(`${row.hn}:${row.monthKey}`);
    visitsByHn.set(row.hn, (visitsByHn.get(row.hn) ?? 0) + visits);
    homeVisitsByMonth.set(
      row.monthKey,
      (homeVisitsByMonth.get(row.monthKey) ?? 0) + visits,
    );
    totalHomeVisits += visits;
  }

  // Aggregate target patients across registries, months, and RPSTs in O(n) memory
  const registryHns: Record<RegistryId, Set<string>> = {
    palliative: new Set(),
    cancer: new Set(),
    stroke: new Set(),
    ami: new Set(),
    copd: new Set(),
    ckd: new Set(),
    psychiatry: new Set(),
  };
  const overallTargetHns = new Set<string>();
  const palliativeFamilyHns = new Set<string>();
  const targetHnsByMonth = new Map<string, Set<string>>();
  const visitedTargetHnsByMonth = new Map<string, Set<string>>();
  const rpstByHn = new Map<string, { id: string; name: string }>();

  for (const row of targetRows) {
    overallTargetHns.add(row.hn);
    if (!rpstByHn.has(row.hn)) {
      rpstByHn.set(row.hn, { id: row.rpstId, name: row.rpstName });
    }

    for (const def of registryDefs) {
      if (Number(row[def.id]) === 1) {
        registryHns[def.id].add(row.hn);
      }
    }
    if (Number(row.palliativeFamily) === 1) {
      palliativeFamilyHns.add(row.hn);
    }

    let monthSet = targetHnsByMonth.get(row.monthKey);
    if (!monthSet) {
      monthSet = new Set();
      targetHnsByMonth.set(row.monthKey, monthSet);
    }
    monthSet.add(row.hn);

    if (visitedHnMonthSet.has(`${row.hn}:${row.monthKey}`)) {
      let visitedMonthSet = visitedTargetHnsByMonth.get(row.monthKey);
      if (!visitedMonthSet) {
        visitedMonthSet = new Set();
        visitedTargetHnsByMonth.set(row.monthKey, visitedMonthSet);
      }
      visitedMonthSet.add(row.hn);
    }
  }

  // 5. Batched prior-history lookup ONLY for the matched distinct HNs
  const returningByRegistry = await fetchPriorReturningSets(
    [...overallTargetHns],
    startDate,
  );

  // Pain Score distinct HNs
  const painAssessedHns = new Set<string>();
  for (const row of painNotes) {
    if (recordedPainScore(row.history)) {
      painAssessedHns.add(row.hn);
    }
  }

  // Monthly trend series
  const monthKeys = Array.from(
    new Set([...targetHnsByMonth.keys(), ...homeVisitsByMonth.keys()]),
  ).sort();

  const monthlyTrend: KpiMonthlyPoint[] = monthKeys.map((monthKey) => {
    const targetPatients = targetHnsByMonth.get(monthKey)?.size ?? 0;
    const visitedPatients = visitedTargetHnsByMonth.get(monthKey)?.size ?? 0;
    return {
      monthKey,
      label: formatThaiMonthKey(monthKey),
      targetPatients,
      visitedPatients,
      homeVisits: homeVisitsByMonth.get(monthKey) ?? 0,
      coverageRate: calcRate(visitedPatients, targetPatients) ?? 0,
    };
  });

  // RPST scorecard aggregation
  const rpstBuckets = new Map<
    string,
    {
      id: string;
      name: string;
      targetPatients: number;
      visitedPatients: number;
      homeVisits: number;
    }
  >();

  for (const hn of overallTargetHns) {
    const unit = rpstByHn.get(hn) ?? { id: "", name: "นอกเขตบริการ" };
    const key = `${unit.id}::${unit.name}`;
    let bucket = rpstBuckets.get(key);
    if (!bucket) {
      bucket = {
        id: unit.id,
        name: unit.name,
        targetPatients: 0,
        visitedPatients: 0,
        homeVisits: 0,
      };
      rpstBuckets.set(key, bucket);
    }
    bucket.targetPatients += 1;
    const visits = visitsByHn.get(hn) ?? 0;
    if (visits > 0) {
      bucket.visitedPatients += 1;
      bucket.homeVisits += visits;
    }
  }

  const byRpst: KpiRpstRow[] = [...rpstBuckets.values()]
    .map((bucket) => ({
      ...bucket,
      coverageRate: calcRate(bucket.visitedPatients, bucket.targetPatients) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.targetPatients - a.targetPatients || a.name.localeCompare(b.name, "th"),
    );

  // CT Scan summary
  const ctBuckets = new Map<
    string,
    { items: number; patients: number; amount: number }
  >();
  let ctTotalItems = 0;
  let ctTotalAmount = 0;

  for (const row of ctData.rows) {
    const label = mapHipdataLabel(row.hipdataCode);
    const items = Number(row.items ?? 0);
    const patients = Number(row.patients ?? 0);
    const amount = Number(row.amount ?? 0);
    ctTotalItems += items;
    ctTotalAmount += amount;

    const existing = ctBuckets.get(label);
    if (existing) {
      existing.items += items;
      existing.patients += patients;
      existing.amount += amount;
    } else {
      ctBuckets.set(label, { items, patients, amount });
    }
  }

  const ctSummary: KpiCtSummary = {
    totalItems: ctTotalItems,
    totalPatients: ctData.totalPatients,
    totalAmount: ctTotalAmount,
    avgPerPatient:
      ctData.totalPatients > 0
        ? Math.round(ctTotalAmount / ctData.totalPatients)
        : 0,
    byPttype: Array.from(ctBuckets, ([group, stats]) => ({
      group,
      ...stats,
    })).sort((a, b) => b.amount - a.amount),
  };

  // Build 12 KPI Indicators + 7-registry Cohort table
  const cohorts: KpiCohortRow[] = [];
  const indicators: KpiIndicator[] = [];

  for (const def of registryDefs) {
    const hnSet = registryHns[def.id];
    const visitSet = def.psychOnly ? psychVisitedHns : generalVisitedHns;
    const returningSet = returningByRegistry[def.id];

    let visited = 0;
    let returning = 0;
    for (const hn of hnSet) {
      if (visitSet.has(hn)) visited += 1;
      if (returningSet.has(hn)) returning += 1;
    }

    const total = hnSet.size;
    const newPatients = Math.max(0, total - returning);
    const rate = calcRate(visited, total);

    cohorts.push({
      id: def.id,
      label: def.label,
      code: def.code,
      href: def.href,
      newPatients,
      returningPatients: returning,
      totalPatients: total,
      visitedPatients: visited,
      coverageRate: rate ?? 0,
    });

    indicators.push({
      id: `coverage-${def.id}`,
      code: def.kpiCode,
      category: "ความครอบคลุมการเยี่ยมบ้านรายทะเบียน",
      title: `อัตราการเยี่ยมบ้าน${def.label}`,
      description: `รหัสโรค ${def.code} · นับผู้ป่วยที่ได้รับการเยี่ยมบ้านในช่วงเวลาที่เลือกเทียบกับผู้ป่วยในทะเบียนทั้งหมด`,
      numerator: visited,
      denominator: total,
      numeratorLabel: "เยี่ยมบ้านแล้ว",
      denominatorLabel: "ผู้ป่วยทั้งหมด",
      rate,
      targetPercent: def.targetPercent,
      unit: "ราย",
      status: evaluateStatus(rate, def.targetPercent),
      href: def.href,
    });
  }

  const palliativeTotal = registryHns.palliative.size;
  let palliativeReturning = 0;
  for (const hn of registryHns.palliative) {
    if (returningByRegistry.palliative.has(hn)) palliativeReturning += 1;
  }
  const palliativeNew = Math.max(0, palliativeTotal - palliativeReturning);
  const palliativeFamily = palliativeFamilyHns.size;
  const palliativePain = painAssessedHns.size;

  const familyRate = calcRate(palliativeFamily, palliativeTotal);
  const painRate = calcRate(palliativePain, palliativeTotal);
  const newCaseRate = calcRate(palliativeNew, palliativeTotal);

  indicators.push(
    {
      id: "palliative-family-meeting",
      code: "KPI-08",
      category: "คุณภาพการดูแลประคับประคอง",
      title: "อัตราการจัดทำ Advance Care Planning (Z718) ในผู้ป่วยประคับประคอง",
      description:
        "ผู้ป่วย Z515 ที่ได้รับการบันทึก Advance Care Planning (Z718) ในช่วงเวลาที่เลือก",
      numerator: palliativeFamily,
      denominator: palliativeTotal,
      numeratorLabel: "พบ Z718",
      denominatorLabel: "ผู้ป่วย Z515",
      rate: familyRate,
      targetPercent: 50,
      unit: "ราย",
      status: evaluateStatus(familyRate, 50),
      href: "/palliative",
    },
    {
      id: "palliative-pain-score",
      code: "KPI-09",
      category: "คุณภาพการดูแลประคับประคอง",
      title: "อัตราการประเมินคะแนนความปวด (Pain Score) ในผู้ป่วยประคับประคอง",
      description:
        "ผู้ป่วย Z515 ที่มีบันทึกคะแนน PS (0–10/10) ใน opdscreen.hpi",
      numerator: palliativePain,
      denominator: palliativeTotal,
      numeratorLabel: "ประเมิน PS แล้ว",
      denominatorLabel: "ผู้ป่วย Z515",
      rate: painRate,
      targetPercent: 60,
      unit: "ราย",
      status: evaluateStatus(painRate, 60),
      href: "/palliative/reports?report=pain",
    },
    {
      id: "palliative-new-case",
      code: "KPI-10",
      category: "คุณภาพการดูแลประคับประคอง",
      title: "สัดส่วนผู้ป่วยประคับประคองรายใหม่ (New Case Rate)",
      description:
        "ผู้ป่วยที่พบรหัส Z515 เป็นครั้งแรกในช่วงเวลาที่เลือก เทียบกับผู้ป่วย Z515 ทั้งหมด",
      numerator: palliativeNew,
      denominator: palliativeTotal,
      numeratorLabel: "รายใหม่",
      denominatorLabel: "ผู้ป่วย Z515",
      rate: newCaseRate,
      targetPercent: null,
      unit: "ราย",
      status: "monitor",
      href: "/palliative/reports?report=comparison",
    },
  );

  const overallTotal = overallTargetHns.size;
  let overallVisited = 0;
  for (const hn of overallTargetHns) {
    if (generalVisitedHns.has(hn)) overallVisited += 1;
  }
  const overallRate = calcRate(overallVisited, overallTotal);

  indicators.push(
    {
      id: "overall-home-visit",
      code: "KPI-11",
      category: "ภาพรวมระบบและรังสีวินิจฉัย",
      title: "ความครอบคลุมการเยี่ยมบ้านผู้ป่วยกลุ่มเป้าหมายรวม (7 ทะเบียน)",
      description:
        "ผู้ป่วยกลุ่มเป้าหมายรวมไม่นับซ้ำ HN ที่ได้รับการเยี่ยมบ้านในช่วงเวลาที่เลือก",
      numerator: overallVisited,
      denominator: overallTotal,
      numeratorLabel: "เยี่ยมบ้านแล้ว",
      denominatorLabel: "กลุ่มเป้าหมายรวม",
      rate: overallRate,
      targetPercent: 70,
      unit: "ราย",
      status: evaluateStatus(overallRate, 70),
      href: "/workspace",
    },
    {
      id: "ct-scan-utilization",
      code: "KPI-12",
      category: "ภาพรวมระบบและรังสีวินิจฉัย",
      title: "ปริมาณการส่งตรวจ CT Scan และมูลค่าค่าใช้จ่ายรวม",
      description: `มูลค่ารวม ${ctSummary.totalAmount.toLocaleString("th-TH")} บาท (เฉลี่ย ${ctSummary.avgPerPatient.toLocaleString("th-TH")} บาท/ราย)`,
      numerator: ctSummary.totalItems,
      denominator: ctSummary.totalPatients,
      numeratorLabel: "รายการตรวจ",
      denominatorLabel: "ผู้ป่วย (HN)",
      rate: null,
      targetPercent: null,
      unit: "รายการ",
      status: "monitor",
      href: "/ct-scan",
    },
  );

  const evaluatedIndicators = indicators.filter(
    (item) => item.targetPercent !== null && item.rate !== null,
  );
  const passedCount = evaluatedIndicators.filter(
    (item) => item.status === "pass",
  ).length;

  return {
    filters,
    indicators,
    passedCount,
    evaluatedCount: evaluatedIndicators.length,
    overallCoverageRate: overallRate ?? 0,
    totalTargetPatients: overallTotal,
    totalVisitedPatients: overallVisited,
    totalHomeVisits,
    monthlyTrend,
    byRpst,
    cohorts,
    ctSummary,
  };
}

type DrilldownRawRow = RowDataPacket & {
  hn: string;
  fullName: string | null;
  phone: string | null;
  healthCenter: string | null;
  lastVisit: string | Date | null;
  met: number | string;
};

export async function getKpiIndicatorPatients(
  indicatorId: string,
  filters: KpiFilters,
): Promise<KpiIndicatorPatientRow[]> {
  const { sql: hcSql, params: hcParams } = buildHealthCenterCondition(
    filters.healthCenterId,
  );
  const dates = [filters.startDate, filters.endDate];

  const baseSelect = `
    CONCAT_WS(' ', CONCAT_WS('', pt.pname, pt.fname), pt.lname) AS fullName,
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
    ) AS healthCenter`;

  let diagSql = anyTargetSql;
  let metSql = "";
  let metLabelYes = "เยี่ยมบ้านแล้ว";
  let metLabelNo = "ยังไม่เยี่ยม";
  let extraDateParams: string[] = [];

  if (indicatorId.startsWith("coverage-")) {
    const regId = indicatorId.replace("coverage-", "");
    const def = registryDefs.find((d) => d.id === regId);
    if (!def) return [];
    diagSql = def.diagnosisSql;
    const csFilter = def.psychOnly
      ? "oc.ovst_community_service_type_id = 18"
      : "oc.ovst_community_service_type_id BETWEEN 1 AND 103";
    metSql = `EXISTS (
      SELECT 1 FROM ovst_community_service oc
      JOIN vn_stat ov2 ON ov2.vn = oc.vn
      WHERE ov2.hn = agg.hn
        AND COALESCE(DATE(oc.entry_datetime), ov2.vstdate) BETWEEN ? AND ?
        AND ${csFilter}
    )`;
    extraDateParams = [...dates];
  } else if (indicatorId === "overall-home-visit") {
    diagSql = anyTargetSql;
    metSql = `EXISTS (
      SELECT 1 FROM ovst_community_service oc
      JOIN vn_stat ov2 ON ov2.vn = oc.vn
      WHERE ov2.hn = agg.hn
        AND COALESCE(DATE(oc.entry_datetime), ov2.vstdate) BETWEEN ? AND ?
        AND oc.ovst_community_service_type_id BETWEEN 1 AND 103
    )`;
    extraDateParams = [...dates];
  } else if (indicatorId === "palliative-family-meeting") {
    diagSql = palliativeDef.diagnosisSql;
    metSql = `EXISTS (
      SELECT 1 FROM vn_stat ov2
      WHERE ov2.hn = agg.hn
        AND ov2.vstdate BETWEEN ? AND ?
        AND 'Z718' IN (ov2.pdx, ov2.dx0, ov2.dx1, ov2.dx2, ov2.dx3, ov2.dx4, ov2.dx5)
    )`;
    metLabelYes = "พบ Z718 แล้ว";
    metLabelNo = "ยังไม่พบ Z718";
    extraDateParams = [...dates];
  } else if (indicatorId === "palliative-pain-score") {
    diagSql = palliativeDef.diagnosisSql;
    metSql = `EXISTS (
      SELECT 1 FROM opdscreen os
      WHERE os.hn = agg.hn
        AND os.vstdate BETWEEN ? AND ?
        AND os.hpi REGEXP 'PS[[:space:]:=]*(10|[0-9])[[:space:]]*/[[:space:]]*10'
    )`;
    metLabelYes = "ประเมิน PS แล้ว";
    metLabelNo = "ยังไม่ประเมิน PS";
    extraDateParams = [...dates];
  } else if (indicatorId === "palliative-new-case") {
    diagSql = palliativeDef.diagnosisSql;
    metSql = `NOT EXISTS (
      SELECT 1 FROM vn_stat ov2
      WHERE ov2.hn = agg.hn
        AND ov2.vstdate < ?
        AND ${palliativeDef.diagnosisSql}
    )`;
    metLabelYes = "ผู้ป่วยรายใหม่";
    metLabelNo = "ผู้ป่วยรายเก่า";
    extraDateParams = [filters.startDate];
  } else if (indicatorId === "ct-scan-utilization") {
    return readHosxp(async (connection) => {
      const [rows] = await connection.execute<DrilldownRawRow[]>(
        `SELECT agg.hn, agg.lastVisit, ${baseSelect}, 1 AS met
         FROM (
           SELECT op.hn, MAX(op.vstdate) AS lastVisit
           FROM opitemrece op
           WHERE op.vstdate BETWEEN ? AND ?
             AND ${ctScanIcodeSql}
           GROUP BY op.hn
         ) agg
         JOIN patient pt ON pt.hn = agg.hn
         WHERE 1=1 ${hcSql}
         ORDER BY agg.lastVisit DESC
         LIMIT 200`,
        [...dates, ...hcParams],
      );
      return rows.map((r) => ({
        hn: String(r.hn).trim(),
        fullName: r.fullName?.trim() || "ไม่ระบุชื่อ",
        phone: r.phone?.trim() || null,
        healthCenter: r.healthCenter?.trim() || "นอกเขตบริการ",
        lastVisit:
          r.lastVisit instanceof Date
            ? r.lastVisit.toISOString().slice(0, 10)
            : String(r.lastVisit ?? "").slice(0, 10),
        met: true,
        metLabel: "ตรวจ CT Scan แล้ว",
      }));
    }, "kpi.drilldown.ct-scan");
  } else {
    return [];
  }

  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<DrilldownRawRow[]>(
      `SELECT agg.hn, agg.lastVisit, ${baseSelect}, (${metSql}) AS met
       FROM (
         SELECT ov.hn, MAX(ov.vstdate) AS lastVisit
         FROM vn_stat ov
         WHERE ov.vstdate BETWEEN ? AND ?
           AND ${diagSql}
         GROUP BY ov.hn
       ) agg
       JOIN patient pt ON pt.hn = agg.hn
       WHERE 1=1 ${hcSql}
       ORDER BY met ASC, agg.lastVisit DESC
       LIMIT 200`,
      [...extraDateParams, ...dates, ...hcParams],
    );

    return rows.map((r) => {
      const met = Number(r.met) === 1;
      return {
        hn: String(r.hn).trim(),
        fullName: r.fullName?.trim() || "ไม่ระบุชื่อ",
        phone: r.phone?.trim() || null,
        healthCenter: r.healthCenter?.trim() || "นอกเขตบริการ",
        lastVisit:
          r.lastVisit instanceof Date
            ? r.lastVisit.toISOString().slice(0, 10)
            : String(r.lastVisit ?? "").slice(0, 10),
        met,
        metLabel: met ? metLabelYes : metLabelNo,
      };
    });
  }, `kpi.drilldown.${indicatorId}`);
}
