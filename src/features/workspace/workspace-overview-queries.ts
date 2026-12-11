import "server-only";

import type { RowDataPacket } from "mysql2/promise";
import { cacheLife, cacheTag } from "next/cache";
import { amiQueryConfig } from "@/features/ami/config";
import { ckdQueryConfig } from "@/features/ckd/config";
import { copdQueryConfig } from "@/features/copd/config";
import { psychiatryQueryConfig } from "@/features/psychiatry/config";
import { strokeQueryConfig } from "@/features/stroke/config";
import { readHosxp } from "@/lib/hosxp/read";

export type RegistryCountItem = {
  id: string;
  label: string;
  shortLabel: string;
  code: string;
  href: string;
  count: number;
  fillToken: string;
};

export type WorkspaceOverviewMetrics = {
  startDate: string;
  endDate: string;
  totalTargetPatients: number;
  visitedTargetPatients: number;
  unvisitedTargetPatients: number;
  totalHomeVisits: number;
  ctScanItems: number;
  ctScanPatients: number;
  ctScanAmount: number;
  countsByRegistry: Record<string, number>;
  chartData: RegistryCountItem[];
};

const diagnosisColumns = "ov.pdx, ov.dx0, ov.dx1, ov.dx2, ov.dx3, ov.dx4, ov.dx5";
const palliativeSql = `'Z515' IN (${diagnosisColumns})`;
const cancerSql = "ov.pdx LIKE 'C%'";
const strokeSql = strokeQueryConfig.diagnosisSql;
const amiSql = amiQueryConfig.diagnosisSql;
const copdSql = copdQueryConfig.diagnosisSql;
const ckdSql = ckdQueryConfig.diagnosisSql;
const psychiatrySql = psychiatryQueryConfig.diagnosisSql;

const anyTargetSql = [
  palliativeSql,
  cancerSql,
  strokeSql,
  amiSql,
  copdSql,
  ckdSql,
  psychiatrySql,
]
  .map((clause) => `(${clause})`)
  .join(" OR ");

const ctScanIcodeSql =
  "op.icode IN ('3003202','3003205','3003207','3003209','3003210','3003214','3003222','3003224','3003225','3003226','3003228','3003229','3003230','3003614','3003618')";

type TargetHnRow = RowDataPacket & {
  hn: string;
  palliative: number | string;
  cancer: number | string;
  stroke: number | string;
  ami: number | string;
  copd: number | string;
  ckd: number | string;
  psychiatry: number | string;
};

type HomeVisitRow = RowDataPacket & {
  hn: string;
  visitCount: number | string;
};

type CtScanSummaryRow = RowDataPacket & {
  totalItems: number | string;
  totalPatients: number | string;
  totalAmount: number | string;
};

export async function getWorkspaceOverviewMetrics(
  startDate: string,
  endDate: string,
): Promise<WorkspaceOverviewMetrics> {
  "use cache";
  cacheLife("minutes");
  cacheTag("hosxp-overview");

  // Run all 3 non-correlated queries in parallel (zero correlated EXISTS subqueries!)
  const [targetRows, homeVisitRows, ctRow] = await Promise.all([
    readHosxp(async (connection) => {
      const [rows] = await connection.execute<TargetHnRow[]>(
        `SELECT
          ov.hn,
          MAX(${palliativeSql}) AS palliative,
          MAX(${cancerSql}) AS cancer,
          MAX(${strokeSql}) AS stroke,
          MAX(${amiSql}) AS ami,
          MAX(${copdSql}) AS copd,
          MAX(${ckdSql}) AS ckd,
          MAX(${psychiatrySql}) AS psychiatry
        FROM vn_stat ov
        JOIN patient pt ON pt.hn = ov.hn
        WHERE ov.vstdate BETWEEN ? AND ?
          AND (${anyTargetSql})
        GROUP BY ov.hn`,
        [startDate, endDate],
      );
      return rows;
    }, "workspace.overview-targets"),

    readHosxp(async (connection) => {
      const [rows] = await connection.execute<HomeVisitRow[]>(
        `SELECT
          ov.hn,
          COUNT(DISTINCT ov.vn) AS visitCount
        FROM ovst_community_service oc
        JOIN vn_stat ov ON ov.vn = oc.vn
        WHERE ov.vstdate BETWEEN ? AND ?
          AND oc.ovst_community_service_type_id BETWEEN 1 AND 103
        GROUP BY ov.hn`,
        [startDate, endDate],
      );
      return rows;
    }, "workspace.overview-visits"),

    readHosxp(async (connection) => {
      const [[row]] = await connection.execute<CtScanSummaryRow[]>(
        `SELECT
          COUNT(*) AS totalItems,
          COUNT(DISTINCT op.hn) AS totalPatients,
          COALESCE(ROUND(SUM(op.sum_price), 0), 0) AS totalAmount
        FROM opitemrece op
        WHERE ${ctScanIcodeSql}
          AND op.vstdate BETWEEN ? AND ?`,
        [startDate, endDate],
      );
      return row;
    }, "workspace.overview-ct"),
  ]);

  const visitedHns = new Set<string>();
  let totalHomeVisits = 0;
  for (const row of homeVisitRows) {
    const visits = Number(row.visitCount ?? 0);
    if (visits > 0) {
      visitedHns.add(row.hn);
      totalHomeVisits += visits;
    }
  }

  let palliative = 0;
  let cancer = 0;
  let stroke = 0;
  let ami = 0;
  let copd = 0;
  let ckd = 0;
  let psychiatry = 0;
  let visitedTargetPatients = 0;

  for (const row of targetRows) {
    if (Number(row.palliative) === 1) palliative += 1;
    if (Number(row.cancer) === 1) cancer += 1;
    if (Number(row.stroke) === 1) stroke += 1;
    if (Number(row.ami) === 1) ami += 1;
    if (Number(row.copd) === 1) copd += 1;
    if (Number(row.ckd) === 1) ckd += 1;
    if (Number(row.psychiatry) === 1) psychiatry += 1;
    if (visitedHns.has(row.hn)) visitedTargetPatients += 1;
  }

  const totalTargetPatients = targetRows.length;
  const ctScanItems = Number(ctRow?.totalItems ?? 0);

  const countsByRegistry: Record<string, number> = {
    palliative,
    cancer,
    stroke,
    ami,
    copd,
    ckd,
    psychiatry,
    "ct-scan": ctScanItems,
  };

  const chartData: RegistryCountItem[] = [
    {
      id: "palliative",
      label: "ผู้ป่วยประคับประคอง",
      shortLabel: "Palliative",
      code: "Z515",
      href: "/palliative",
      count: palliative,
      fillToken: "var(--chart-1)",
    },
    {
      id: "cancer",
      label: "ผู้ป่วยโรคมะเร็ง",
      shortLabel: "มะเร็ง",
      code: "C00–C97",
      href: "/cancer",
      count: cancer,
      fillToken: "var(--chart-4)",
    },
    {
      id: "stroke",
      label: "โรคหลอดเลือดสมอง",
      shortLabel: "Stroke",
      code: "I60–I69",
      href: "/stroke",
      count: stroke,
      fillToken: "var(--chart-2)",
    },
    {
      id: "ami",
      label: "หัวใจขาดเลือดเฉียบพลัน",
      shortLabel: "AMI",
      code: "I21/I252",
      href: "/ami",
      count: ami,
      fillToken: "var(--chart-3)",
    },
    {
      id: "copd",
      label: "โรคหลอดลมอุดกั้นเรื้อรัง",
      shortLabel: "COPD",
      code: "J44",
      href: "/copd",
      count: copd,
      fillToken: "var(--chart-4)",
    },
    {
      id: "ckd",
      label: "โรคไตเรื้อรังระยะสุดท้าย",
      shortLabel: "CKD 5",
      code: "N185",
      href: "/ckd",
      count: ckd,
      fillToken: "var(--chart-1)",
    },
    {
      id: "psychiatry",
      label: "ผู้ป่วยจิตเวช",
      shortLabel: "จิตเวช",
      code: "F00–F90",
      href: "/psychiatry",
      count: psychiatry,
      fillToken: "var(--chart-2)",
    },
  ];

  return {
    startDate,
    endDate,
    totalTargetPatients,
    visitedTargetPatients,
    unvisitedTargetPatients: Math.max(
      0,
      totalTargetPatients - visitedTargetPatients,
    ),
    totalHomeVisits,
    ctScanItems,
    ctScanPatients: Number(ctRow?.totalPatients ?? 0),
    ctScanAmount: Number(ctRow?.totalAmount ?? 0),
    countsByRegistry,
    chartData,
  };
}
