import "server-only";

import { readHosxp } from "@/lib/hosxp/read";
import { getRcmTableRef, readRcm } from "@/lib/rcm/read";
import type { RowDataPacket } from "mysql2/promise";
import {
  formatEclaimPeriodLabel,
  type PalliativeEclaimData,
  type PalliativeEclaimMonthlySummary,
  type PalliativeEclaimRow,
} from "./types";

type RepeclaimRawRow = RowDataPacket & {
  hn: string | number | null;
  PtName: string | null;
  Rep: string | number | null;
  Day1: string | null;
  tt: string | null;
  PallativeCare: number | string | null;
  FileName: string | null;
};

type PhoneRow = RowDataPacket & {
  hn: string;
  phone: string | null;
};

async function fetchPhonesByHn(hns: string[]): Promise<Map<string, string>> {
  const phoneMap = new Map<string, string>();
  if (hns.length === 0) return phoneMap;

  const chunkSize = 500;
  try {
    await readHosxp(async (connection) => {
      for (let i = 0; i < hns.length; i += chunkSize) {
        const chunk = hns.slice(i, i + chunkSize);
        const placeholders = chunk.map(() => "?").join(", ");
        const [rows] = await connection.execute<PhoneRow[]>(
          `SELECT pt.hn,
            COALESCE(
              NULLIF(NULLIF(TRIM(pt.hometel), ''), '-'),
              NULLIF(NULLIF(TRIM(pt.informtel), ''), '-')
            ) AS phone
          FROM patient pt
          WHERE pt.hn IN (${placeholders})`,
          chunk,
        );
        for (const row of rows) {
          if (row.hn && row.phone) {
            phoneMap.set(String(row.hn).trim(), row.phone);
          }
        }
      }
    }, "palliative-eclaim.phones");
  } catch {
    // Non-fatal: still render E-Claim rows even if HOSxP phone lookup fails
  }

  return phoneMap;
}

function resolvePeriodKey(day1: string | null, fileName: string): string {
  const trimmed = day1?.trim() ?? "";
  if (/^(19|20|25)\d{2}-(0[1-9]|1[0-2])$/.test(trimmed)) {
    return trimmed;
  }
  const match = fileName.match(/(?:^|[^0-9])((?:20|25)\d{2})(0[1-9]|1[0-2])(?:[^0-9]|$)/);
  if (match) {
    return `${match[1]}-${match[2]}`;
  }
  return trimmed;
}

function compareAsc(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export async function getPalliativeEclaimData(): Promise<PalliativeEclaimData> {
  const tableRef = getRcmTableRef("repeclaim");

  const rawRows = await readRcm(async (connection) => {
    const [rows] = await connection.execute<RepeclaimRawRow[]>(
      `SELECT
        hn,
        PtName,
        Rep,
        CONCAT(SUBSTR(FileName, 16, 4), '-', SUBSTR(FileName, 20, 2)) AS Day1,
        SUBSTR(FileName, 20, 2) AS tt,
        PallativeCare,
        FileName
      FROM ${tableRef}
      WHERE PallativeCare > 0
      ORDER BY Day1 DESC, Rep DESC, hn ASC`,
    );
    return rows;
  }, "palliative-eclaim.list");

  const uniqueHns = Array.from(
    new Set(
      rawRows
        .map((row) => (row.hn === null || row.hn === undefined ? "" : String(row.hn).trim()))
        .filter(Boolean),
    ),
  );

  const phoneMap = await fetchPhonesByHn(uniqueHns);

  const monthBuckets = new Map<
    string,
    { amount: number; records: number; patients: Set<string> }
  >();

  let totalAmount = 0;
  const allPatients = new Set<string>();

  const rows: PalliativeEclaimRow[] = rawRows.map((raw, index) => {
    const hn = raw.hn === null || raw.hn === undefined ? "" : String(raw.hn).trim();
    const patientName = raw.PtName?.trim() || "ไม่ระบุชื่อ";
    const rep = raw.Rep === null || raw.Rep === undefined ? "" : String(raw.Rep).trim();
    const fileName = raw.FileName?.trim() || "";
    const periodKey = resolvePeriodKey(raw.Day1, fileName);
    const monthPart = raw.tt?.trim() || "";
    const amount = Number(raw.PallativeCare) || 0;
    const periodLabel = formatEclaimPeriodLabel(periodKey);

    totalAmount += amount;
    if (hn) allPatients.add(hn);

    if (periodKey) {
      const bucket = monthBuckets.get(periodKey);
      if (bucket) {
        bucket.amount += amount;
        bucket.records += 1;
        if (hn) bucket.patients.add(hn);
      } else {
        monthBuckets.set(periodKey, {
          amount,
          records: 1,
          patients: new Set(hn ? [hn] : []),
        });
      }
    }

    return {
      id: `${hn || "row"}-${rep || "rep"}-${periodKey || "dt"}-${index}`,
      hn,
      patientName,
      phone: hn ? (phoneMap.get(hn) ?? null) : null,
      periodKey,
      periodLabel,
      monthPart,
      amount,
      rep,
      fileName,
    };
  });

  const monthlySummary: PalliativeEclaimMonthlySummary[] = Array.from(
    monthBuckets.entries(),
  )
    .sort(([a], [b]) => compareAsc(a, b))
    .map(([periodKey, stats]) => ({
      periodKey,
      periodLabel: formatEclaimPeriodLabel(periodKey),
      amount: Math.round(stats.amount * 100) / 100,
      records: stats.records,
      patients: stats.patients.size,
    }));

  const totalRecords = rows.length;
  const totalPatients = allPatients.size;
  const averageAmount = totalRecords > 0 ? totalAmount / totalRecords : 0;
  const latestPeriodLabel =
    monthlySummary.length > 0
      ? monthlySummary[monthlySummary.length - 1].periodLabel
      : null;

  return {
    rows,
    monthlySummary,
    totalAmount,
    totalRecords,
    totalPatients,
    averageAmount,
    latestPeriodLabel,
  };
}
