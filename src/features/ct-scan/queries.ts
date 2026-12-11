import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { readHosxp } from "@/lib/hosxp/read";
import type {
  CtPttypeGroup,
  CtScanFilters,
  CtScanPttypeSummary,
  CtScanReportData,
  CtScanRow,
} from "./types";

const ctScanIcodes = [
  "3003202",
  "3003205",
  "3003207",
  "3003209",
  "3003210",
  "3003214",
  "3003222",
  "3003224",
  "3003225",
  "3003226",
  "3003228",
  "3003229",
  "3003230",
  "3003614",
  "3003618",
] as const;

const ctScanIcodeSql = `op.icode IN (${ctScanIcodes.map((code) => `'${code}'`).join(", ")})`;
const patientFullName = "CONCAT_WS(' ', CONCAT_WS('', pa.pname, pa.fname), pa.lname)";
const maxCtRows = 2000;

function pttypeCondition(group: CtPttypeGroup): string {
  switch (group) {
    case "ucs":
      return "pt.hipdata_code IN ('UCS')";
    case "ofc_lgo":
      return "pt.hipdata_code IN ('OFC', 'LGO')";
    case "sss":
      return "pt.hipdata_code IN ('SSS')";
    case "other":
      return "COALESCE(pt.hipdata_code, '') NOT IN ('SSS', 'OFC', 'LGO', 'UCS')";
    default:
      return "";
  }
}

function mapHipdataToLabel(code: string | null): string {
  if (code === "UCS") return "บัตรทอง";
  if (code === "OFC" || code === "LGO") return "ข้าราชการ/อปท.";
  if (code === "SSS") return "ประกันสังคม";
  return "อื่นๆ";
}

export async function getCtScanReport(
  filters: CtScanFilters,
): Promise<CtScanReportData> {
  const extraConditions: string[] = [];
  const params: (string | number)[] = [filters.startDate, filters.endDate];

  const ptFilter = pttypeCondition(filters.pttypeGroup);
  if (ptFilter) extraConditions.push(ptFilter);

  const term = filters.term.replace(/[=%_]/g, "=$&");
  if (term) {
    extraConditions.push(
      `(pa.hn LIKE ? ESCAPE '=' OR CONCAT_WS(' ', pa.fname, pa.lname) LIKE ? ESCAPE '=' OR ${patientFullName} LIKE ? ESCAPE '=')`,
    );
    params.push(`${term}%`, `%${term}%`, `%${term}%`);
  }

  const extraSql = extraConditions.length
    ? `AND ${extraConditions.join(" AND ")}`
    : "";

  return readHosxp(async (connection) => {
    const [rawRows] = await connection.execute<
      (RowDataPacket & {
        vstdate: string;
        hn: string;
        icode: string;
        cid: string | null;
        fullName: string;
        phone: string | null;
        pttypeName: string | null;
        hipdataCode: string | null;
        ctName: string | null;
        qty: number | string;
        unitPrice: number | string;
        sumPrice: number | string;
        department: string;
        icd9: string | null;
      })[]
    >(
      `SELECT
        grouped.vstdate,
        grouped.hn,
        grouped.icode,
        NULLIF(TRIM(pa.cid), '') AS cid,
        ${patientFullName} AS fullName,
        COALESCE(
          NULLIF(NULLIF(TRIM(pa.hometel), ''), '-'),
          NULLIF(NULLIF(TRIM(pa.informtel), ''), '-')
        ) AS phone,
        grouped.pttypeName,
        grouped.hipdataCode,
        grouped.ctName,
        grouped.qty,
        grouped.unitPrice,
        grouped.sumPrice,
        grouped.department,
        COALESCE(
          (SELECT GROUP_CONCAT(DISTINCT idx.icd9 ORDER BY idx.icd9 SEPARATOR ', ')
           FROM iptoprt idx
           WHERE idx.an = grouped.an AND NULLIF(TRIM(idx.icd9), '') IS NOT NULL),
          (SELECT GROUP_CONCAT(DISTINCT d.icd10 ORDER BY d.icd10 SEPARATOR ', ')
           FROM ovstdiag d
           WHERE d.vn = grouped.vn
             AND SUBSTRING(d.icd10, 1, 1) IN ('0','1','2','3','4','5','6','7','8','9'))
        ) AS icd9
      FROM (
        SELECT
          op.vstdate,
          op.hn,
          op.icode,
          MAX(op.vn) AS vn,
          MAX(op.an) AS an,
          MAX(pt.name) AS pttypeName,
          MAX(pt.hipdata_code) AS hipdataCode,
          MAX(dr.name) AS ctName,
          SUM(op.qty) AS qty,
          ROUND(MAX(op.unitprice), 0) AS unitPrice,
          ROUND(SUM(op.sum_price), 0) AS sumPrice,
          MAX(COALESCE(wa.name, IF(er.vn IS NOT NULL, 'ER', 'OPD'))) AS department
        FROM opitemrece op
        LEFT JOIN nondrugitems dr ON dr.icode = op.icode
        JOIN patient pa ON pa.hn = op.hn
        LEFT JOIN pttype pt ON pt.pttype = op.pttype
        LEFT JOIN an_stat an ON an.an = op.an
        LEFT JOIN ward wa ON wa.ward = an.ward
        LEFT JOIN er_regist er ON er.vn = op.vn
        WHERE ${ctScanIcodeSql}
          AND op.vstdate BETWEEN ? AND ?
          ${extraSql}
        GROUP BY op.vstdate, op.hn, op.icode
        ORDER BY op.vstdate DESC, op.hn ASC, op.icode ASC
        LIMIT ?
      ) grouped
      JOIN patient pa ON pa.hn = grouped.hn
      ORDER BY grouped.vstdate DESC, grouped.hn ASC, grouped.icode ASC`,
      [...params, maxCtRows + 1],
    );

    const truncated = rawRows.length > maxCtRows;
    const rows: CtScanRow[] = rawRows.slice(0, maxCtRows).map((row) => ({
      vstdate: row.vstdate,
      hn: row.hn,
      icode: row.icode,
      cid: row.cid,
      fullName: row.fullName,
      phone: row.phone,
      pttypeName: row.pttypeName,
      hipdataCode: row.hipdataCode,
      ctName: row.ctName,
      qty: Number(row.qty),
      unitPrice: Number(row.unitPrice),
      sumPrice: Number(row.sumPrice),
      department: row.department || "OPD",
      icd9: row.icd9,
    }));

    const patientSet = new Set<string>();
    const pttypeBuckets = new Map<
      string,
      { items: number; patients: Set<string>; amount: number }
    >();

    let totalAmount = 0;
    let totalQty = 0;

    for (const row of rows) {
      totalAmount += row.sumPrice;
      totalQty += row.qty;
      patientSet.add(row.hn);

      const label = mapHipdataToLabel(row.hipdataCode);
      const bucket = pttypeBuckets.get(label);
      if (bucket) {
        bucket.items += 1;
        bucket.amount += row.sumPrice;
        bucket.patients.add(row.hn);
      } else {
        pttypeBuckets.set(label, {
          items: 1,
          patients: new Set([row.hn]),
          amount: row.sumPrice,
        });
      }
    }

    const byPttype: CtScanPttypeSummary[] = Array.from(
      pttypeBuckets,
      ([group, stats]) => ({
        group,
        items: stats.items,
        patients: stats.patients.size,
        amount: stats.amount,
      }),
    ).sort((a, b) => b.amount - a.amount);

    return {
      rows,
      totalAmount,
      totalItems: rows.length,
      totalQty,
      totalPatients: patientSet.size,
      truncated,
      byPttype,
    };
  }, "ct-scan.report");
}
