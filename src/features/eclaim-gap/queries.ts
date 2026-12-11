import "server-only";

import { formatEclaimPeriodLabel } from "@/features/palliative-eclaim/types";
import { getBangkokDate } from "@/lib/dates";
import { readHosxp } from "@/lib/hosxp/read";
import { getRcmTableRef, readRcm } from "@/lib/rcm/read";
import type { RowDataPacket } from "mysql2/promise";
import type {
  EclaimGapCoverageSummary,
  EclaimGapData,
  EclaimGapFilters,
  EclaimGapHealthCenterSummary,
  EclaimGapPatientRow,
  EclaimGapPriority,
} from "./types";

type HosxpZ515Row = RowDataPacket & {
  hn: string;
  fullName: string | null;
  phone: string | null;
  age: number | string | null;
  lastVisit: string | Date | null;
  firstVisit: string | Date | null;
  visitCount: number | string;
  homeVisitCount: number | string;
  hasZ718: number | string;
  pdx: string | null;
  healthCenter: string | null;
  pttypeName: string | null;
  hipdataCode: string | null;
  deceased: number | string;
};

type RcmClaimRow = RowDataPacket & {
  hn: string | number | null;
  Rep: string | number | null;
  Day1: string | null;
  PallativeCare: number | string | null;
  FileName: string | null;
};

type AggregatedClaim = {
  amount: number;
  claimCount: number;
  latestRep: string | null;
  latestPeriodKey: string;
  latestPeriodLabel: string | null;
};

const DIAGNOSIS_COLS = "ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5";
const Z515_SQL = `'Z515' IN (${DIAGNOSIS_COLS})`;
const Z718_SQL = `'Z718' IN (${DIAGNOSIS_COLS})`;

function toIsoDate(value: string | Date | null): string {
  if (!value) return "";
  if (typeof value === "string") return value.slice(0, 10);
  if (value instanceof Date && Number.isFinite(value.valueOf())) {
    return getBangkokDate(value);
  }
  return "";
}

function normalizeHnKey(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return "";
  const trimmed = String(raw).trim();
  if (!trimmed) return "";
  return trimmed.replace(/^0+/, "") || trimmed;
}

function resolvePeriodKey(day1: string | null, fileName: string): string {
  const trimmed = day1?.trim() ?? "";
  if (/^(19|20|25)\d{2}-(0[1-9]|1[0-2])$/.test(trimmed)) {
    return trimmed;
  }
  const match = fileName.match(
    /(?:^|[^0-9])((?:20|25)\d{2})(0[1-9]|1[0-2])(?:[^0-9]|$)/,
  );
  if (match) {
    return `${match[1]}-${match[2]}`;
  }
  return trimmed;
}

function classifyCoverage(
  hipdataCode: string | null,
  pttypeName: string | null,
): { group: string; isUc: boolean } {
  const hip = (hipdataCode ?? "").trim().toUpperCase();
  const name = (pttypeName ?? "").trim();

  if (
    hip === "UCS" ||
    hip === "WEL" ||
    hip === "DIS" ||
    name.includes("บัตรทอง") ||
    name.includes("UC") ||
    name.includes("หลักประกันสุขภาพ")
  ) {
    return { group: "สิทธิบัตรทอง (UCS)", isUc: true };
  }
  if (
    hip === "OFC" ||
    hip === "LGO" ||
    name.includes("ข้าราชการ") ||
    name.includes("อปท") ||
    name.includes("จ่ายตรง")
  ) {
    return { group: "สิทธิข้าราชการ / อปท.", isUc: false };
  }
  if (hip === "SSS" || hip === "SSI" || name.includes("ประกันสังคม")) {
    return { group: "สิทธิประกันสังคม (SSS)", isUc: false };
  }
  return { group: "สิทธิอื่นๆ / ชำระเอง", isUc: false };
}

export function getDefaultFiscalRange(now = new Date()): {
  startDate: string;
  endDate: string;
  today: string;
} {
  const today = getBangkokDate(now);
  const [year, month] = today.split("-").map(Number);
  // Thai hospital fiscal year begins Oct 1
  const fiscalStartYear = month >= 10 ? year : year - 1;
  return {
    startDate: `${fiscalStartYear}-10-01`,
    endDate: today,
    today,
  };
}

export async function getEclaimGapData(
  filters: EclaimGapFilters,
): Promise<EclaimGapData> {
  const params: string[] = [filters.startDate, filters.endDate];
  const patientConditions: string[] = [];

  if (filters.healthCenterId && filters.healthCenterId !== "all") {
    patientConditions.push(`EXISTS (
      SELECT 1 FROM zbm_rpst zr
      WHERE zr.chwpart = pt.chwpart
        AND zr.amppart = pt.amppart
        AND zr.tmbpart = pt.tmbpart
        AND LPAD(TRIM(zr.moopart), 2, '0') = LPAD(TRIM(pt.moopart), 2, '0')
        AND CAST(zr.rpst_id AS CHAR) = ?
    )`);
    params.push(filters.healthCenterId);
  }

  if (filters.status === "alive") {
    patientConditions.push("COALESCE(pt.death, '') <> 'Y'");
  } else if (filters.status === "deceased") {
    patientConditions.push("pt.death = 'Y'");
  }

  const patientWhere = patientConditions.length
    ? `WHERE ${patientConditions.join(" AND ")}`
    : "";

  const hosxpPromise = readHosxp(async (connection) => {
    const [rows] = await connection.execute<HosxpZ515Row[]>(
      `SELECT
        agg.hn,
        CONCAT_WS(' ', CONCAT_WS('', pt.pname, pt.fname), pt.lname) AS fullName,
        COALESCE(
          NULLIF(NULLIF(TRIM(pt.hometel), ''), '-'),
          NULLIF(NULLIF(TRIM(pt.informtel), ''), '-')
        ) AS phone,
        TIMESTAMPDIFF(YEAR, pt.birthday, CURDATE()) AS age,
        agg.lastVisit,
        agg.firstVisit,
        agg.visitCount,
        agg.hasZ718,
        (
          SELECT COUNT(DISTINCT a1.vn)
          FROM ovst_community_service a1
          INNER JOIN vn_stat vn ON vn.vn = a1.vn
          WHERE vn.hn = agg.hn
            AND a1.ovst_community_service_type_id BETWEEN 1 AND 103
        ) AS homeVisitCount,
        (
          SELECT vn2.pdx
          FROM vn_stat vn2
          WHERE vn2.hn = agg.hn AND vn2.vstdate = agg.lastVisit
          ORDER BY vn2.vn DESC
          LIMIT 1
        ) AS pdx,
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
        pp.name AS pttypeName,
        pp.hipdata_code AS hipdataCode,
        CASE WHEN pt.death = 'Y' THEN 1 ELSE 0 END AS deceased
      FROM (
        SELECT
          ov.hn,
          MAX(ov.vstdate) AS lastVisit,
          MIN(ov.vstdate) AS firstVisit,
          COUNT(DISTINCT ov.vn) AS visitCount,
          MAX(CASE WHEN ${Z718_SQL} THEN 1 ELSE 0 END) AS hasZ718,
          SUBSTRING_INDEX(
            GROUP_CONCAT(ov.pttype ORDER BY ov.vstdate DESC, ov.vn DESC SEPARATOR ','),
            ',',
            1
          ) AS latestPttype
        FROM vn_stat ov
        WHERE ov.vstdate BETWEEN ? AND ?
          AND ${Z515_SQL}
        GROUP BY ov.hn
      ) agg
      JOIN patient pt ON pt.hn = agg.hn
      LEFT JOIN pttype pp ON pp.pttype = COALESCE(NULLIF(agg.latestPttype, ''), pt.pttype)
      ${patientWhere}
      ORDER BY agg.lastVisit DESC, agg.hn ASC`,
      params,
    );
    return rows;
  }, "eclaim-gap.hosxp-z515");

  const rcmTableRef = getRcmTableRef("repeclaim");
  let rcmConnected = true;
  let rcmError: string | null = null;

  const rcmPromise = readRcm(async (connection) => {
    const [rows] = await connection.execute<RcmClaimRow[]>(
      `SELECT
        hn,
        Rep,
        CONCAT(SUBSTR(FileName, 16, 4), '-', SUBSTR(FileName, 20, 2)) AS Day1,
        PallativeCare,
        FileName
      FROM ${rcmTableRef}
      WHERE PallativeCare > 0`,
    );
    return rows;
  }, "eclaim-gap.rcm-repeclaim").catch((err: unknown) => {
    rcmConnected = false;
    rcmError =
      err instanceof Error
        ? err.message
        : "ไม่สามารถเชื่อมต่อฐานข้อมูล RCM (repeclaim) ได้";
    return [] as RcmClaimRow[];
  });

  const [hosxpRows, rcmRows] = await Promise.all([hosxpPromise, rcmPromise]);

  // Index RCM claims by normalized HN
  const claimsByHn = new Map<string, AggregatedClaim>();
  for (const raw of rcmRows) {
    const key = normalizeHnKey(raw.hn);
    if (!key) continue;

    const amount = Number(raw.PallativeCare) || 0;
    const fileName = raw.FileName?.trim() || "";
    const periodKey = resolvePeriodKey(raw.Day1, fileName);
    const periodLabel = periodKey ? formatEclaimPeriodLabel(periodKey) : null;
    const rep =
      raw.Rep === null || raw.Rep === undefined ? null : String(raw.Rep).trim();

    const existing = claimsByHn.get(key);
    if (existing) {
      existing.amount += amount;
      existing.claimCount += 1;
      if (periodKey && (!existing.latestPeriodKey || periodKey > existing.latestPeriodKey)) {
        existing.latestPeriodKey = periodKey;
        existing.latestPeriodLabel = periodLabel;
        existing.latestRep = rep;
      }
    } else {
      claimsByHn.set(key, {
        amount,
        claimCount: 1,
        latestRep: rep,
        latestPeriodKey: periodKey,
        latestPeriodLabel: periodLabel,
      });
    }
  }

  const hcBuckets = new Map<
    string,
    { total: number; reimbursed: number; gap: number; amount: number }
  >();
  const covBuckets = new Map<
    string,
    { total: number; reimbursed: number; gap: number; amount: number }
  >();

  let reimbursedPatients = 0;
  let gapPatients = 0;
  let ucGapPatients = 0;
  let totalReimbursedAmount = 0;

  const rows: EclaimGapPatientRow[] = hosxpRows.map((raw) => {
    const hn = String(raw.hn).trim();
    const normKey = normalizeHnKey(hn);
    const claim = claimsByHn.get(normKey);
    const isReimbursed = Boolean(claim && claim.amount > 0);
    const { group: coverageGroup, isUc: isUcScheme } = classifyCoverage(
      raw.hipdataCode,
      raw.pttypeName,
    );
    const healthCenter = raw.healthCenter?.trim() || "นอกเขตบริการ";
    const homeVisitCount = Number(raw.homeVisitCount) || 0;
    const reimbursedAmount = claim ? Math.round(claim.amount * 100) / 100 : 0;

    let priority: EclaimGapPriority = "reimbursed";
    let priorityLabel = "ได้รับเงินแล้ว";

    if (isReimbursed) {
      reimbursedPatients += 1;
      totalReimbursedAmount += reimbursedAmount;
    } else {
      gapPatients += 1;
      if (isUcScheme) {
        ucGapPatients += 1;
        if (homeVisitCount > 0) {
          priority = "high_uc";
          priorityLabel = "โอกาสเบิกสูง (UC + เยี่ยมบ้าน)";
        } else {
          priority = "medium_uc";
          priorityLabel = "ควรตรวจสอบส่งเบิก (UC)";
        }
      } else {
        priority = "other_scheme";
        priorityLabel = "ตรวจสอบตามเกณฑ์สิทธิ";
      }
    }

    const hc = hcBuckets.get(healthCenter);
    if (hc) {
      hc.total += 1;
      if (isReimbursed) {
        hc.reimbursed += 1;
        hc.amount += reimbursedAmount;
      } else {
        hc.gap += 1;
      }
    } else {
      hcBuckets.set(healthCenter, {
        total: 1,
        reimbursed: isReimbursed ? 1 : 0,
        gap: isReimbursed ? 0 : 1,
        amount: isReimbursed ? reimbursedAmount : 0,
      });
    }

    const cov = covBuckets.get(coverageGroup);
    if (cov) {
      cov.total += 1;
      if (isReimbursed) {
        cov.reimbursed += 1;
        cov.amount += reimbursedAmount;
      } else {
        cov.gap += 1;
      }
    } else {
      covBuckets.set(coverageGroup, {
        total: 1,
        reimbursed: isReimbursed ? 1 : 0,
        gap: isReimbursed ? 0 : 1,
        amount: isReimbursed ? reimbursedAmount : 0,
      });
    }

    const ageNum =
      raw.age === null || raw.age === undefined ? null : Number(raw.age);

    return {
      hn,
      fullName: raw.fullName?.trim() || "ไม่ระบุชื่อ",
      phone: raw.phone?.trim() || null,
      age: ageNum !== null && Number.isFinite(ageNum) ? ageNum : null,
      lastVisit: toIsoDate(raw.lastVisit),
      firstVisit: toIsoDate(raw.firstVisit),
      visitCount: Number(raw.visitCount) || 0,
      homeVisitCount,
      hasZ718: Number(raw.hasZ718) === 1,
      pdx: raw.pdx?.trim() || null,
      healthCenter,
      pttypeName: raw.pttypeName?.trim() || "ไม่ระบุสิทธิ",
      coverageGroup,
      isUcScheme,
      deceased: Number(raw.deceased) === 1,
      claimStatus: isReimbursed ? "reimbursed" : "gap",
      priority,
      priorityLabel,
      reimbursedAmount,
      claimCount: claim?.claimCount ?? 0,
      latestRep: claim?.latestRep ?? null,
      latestPeriodLabel: claim?.latestPeriodLabel ?? null,
    };
  });

  // Sort gap rows first (high_uc -> medium_uc -> other_scheme -> reimbursed), then by lastVisit desc
  const priorityRank: Record<EclaimGapPriority, number> = {
    high_uc: 0,
    medium_uc: 1,
    other_scheme: 2,
    reimbursed: 3,
  };
  rows.sort((a, b) => {
    const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
    if (pDiff !== 0) return pDiff;
    return a.lastVisit < b.lastVisit ? 1 : a.lastVisit > b.lastVisit ? -1 : 0;
  });

  const totalServedPatients = rows.length;
  const reimbursementRate =
    totalServedPatients > 0
      ? Math.round((reimbursedPatients / totalServedPatients) * 1000) / 10
      : 0;
  const averagePerReimbursed =
    reimbursedPatients > 0
      ? Math.round((totalReimbursedAmount / reimbursedPatients) * 100) / 100
      : 0;
  const estimatedUcGapBaht = Math.round(averagePerReimbursed * ucGapPatients);

  const byHealthCenter: EclaimGapHealthCenterSummary[] = Array.from(
    hcBuckets.entries(),
  )
    .map(([name, stats]) => ({
      name,
      total: stats.total,
      reimbursed: stats.reimbursed,
      gap: stats.gap,
      reimbursementRate:
        stats.total > 0
          ? Math.round((stats.reimbursed / stats.total) * 1000) / 10
          : 0,
      reimbursedAmount: Math.round(stats.amount * 100) / 100,
    }))
    .sort((a, b) => b.gap - a.gap || b.total - a.total);

  const byCoverage: EclaimGapCoverageSummary[] = Array.from(covBuckets.entries())
    .map(([coverageGroup, stats]) => ({
      coverageGroup,
      total: stats.total,
      reimbursed: stats.reimbursed,
      gap: stats.gap,
      reimbursementRate:
        stats.total > 0
          ? Math.round((stats.reimbursed / stats.total) * 1000) / 10
          : 0,
      reimbursedAmount: Math.round(stats.amount * 100) / 100,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    filters,
    rcmConnected,
    rcmError,
    totalServedPatients,
    reimbursedPatients,
    gapPatients,
    ucGapPatients,
    reimbursementRate,
    totalReimbursedAmount: Math.round(totalReimbursedAmount * 100) / 100,
    averagePerReimbursed,
    estimatedUcGapBaht,
    byHealthCenter,
    byCoverage,
    rows,
  };
}
