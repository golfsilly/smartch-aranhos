import "server-only";

import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { readHosxp } from "@/lib/hosxp/read";
import type {
  PatientEmrData,
  PatientEmrDrugProfile,
  PatientEmrMedicationType,
  PatientEmrPatient,
  PatientEmrSafetySignal,
  PatientEmrSafetySignalType,
  PatientEmrVisit,
  PatientSearchMatch,
  PatientVisitDetail,
} from "./model";

type PatientRow = RowDataPacket & {
  hn: string;
  name: string | null;
  cid_last_four: string | null;
  sex_name: string | null;
  birthday: string | Date | null;
  hometel: string | null;
  informtel: string | null;
  addrpart: string | null;
  moopart: string | null;
  road: string | null;
  thai_address: string | null;
  po_code: string | null;
};

type PatientSearchRow = RowDataPacket & {
  hn: string;
  name: string | null;
  sex_name: string | null;
  birthday: string | Date | null;
  hometel: string | null;
  informtel: string | null;
};

type TableColumnRow = RowDataPacket & { Field: string };

type PatientEmrSourceRow = RowDataPacket & {
  id: string;
  vn: string | number | null;
  event_date: string | Date | null;
  event_type: PatientEmrMedicationType | PatientEmrSafetySignalType;
  title: string | null;
  detail: string | null;
  icode: string | null;
  quantity: number | string | null;
  alert: number | string | null;
};

type DrugitemRow = RowDataPacket & {
  icode: string;
  name: string | null;
  generic_name: string | null;
  strength: string | null;
  units: string | null;
  packqty: number | string | null;
  dosageform: string | null;
  istatus: string | null;
  ttmt_code: string | null;
  therapeutic: string | null;
  did: string | null;
  drugnote: string | null;
  sks_drug_code: string | null;
  tpu_code_list: string | null;
  unitprice: number | string | null;
  ipd_price: number | string | null;
  price2: number | string | null;
  price3: number | string | null;
  ipd_price2: number | string | null;
  ipd_price3: number | string | null;
};

type RecentVisitRow = RowDataPacket & {
  vn: string | number;
  visit_date: string | Date | null;
};

type ScreeningRow = RowDataPacket & {
  vn: string | number;
  visit_date: string | Date | null;
  visit_time: string | null;
  specialty: string | null;
  coverage: string | null;
  weight: number | string | null;
  height: number | string | null;
  bmi: number | string | null;
  bps: number | string | null;
  bpd: number | string | null;
  pulse: number | string | null;
  temperature: number | string | null;
  rr: number | string | null;
  examining_doctor: string | null;
  cc: string | null;
  pe: string | null;
};

type HistoryTakerRow = RowDataPacket & {
  vn: string | number;
  history_taker: string | null;
  entry_datetime: string | Date | null;
  history_id: string | number | null;
};

type ScreenDoctorRow = RowDataPacket & {
  vn: string | number;
  history_taker: string | null;
};

type LabRow = RowDataPacket & {
  vn: string | number;
  id: string;
  name: string | null;
  result: string | null;
  unit: string | null;
  normal_value: string | null;
  abnormal: number | string | null;
  critical: number | string | null;
  confirmed: number | string | null;
};

type XrayRow = RowDataPacket & {
  vn: string | number;
  id: string;
  name: string | null;
  request_doctor_name: string | null;
  order_date: string | Date | null;
  order_time: string | null;
  examined_time: string | null;
  report_date: string | Date | null;
  report_time: string | null;
  report: string | null;
  confirmed: number | string | null;
  normal: number | string | null;
};

type DiagnosisRow = RowDataPacket & {
  vn: string | number;
  id: string;
  code: string | null;
  name: string | null;
  diagnosis_type: string | number | null;
};

const tableColumnsCache = new Map<string, Promise<Set<string>>>();

async function getTableColumns(tableName: string): Promise<Set<string>> {
  let promise = tableColumnsCache.get(tableName);
  if (!promise) {
    promise = readHosxp(async (connection) => {
      const [columns] = await connection.execute<TableColumnRow[]>(
        `SELECT COLUMN_NAME AS Field
           FROM INFORMATION_SCHEMA.COLUMNS
          WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = ?`,
        [tableName],
      );
      return new Set(columns.map((column) => column.Field.toLowerCase()));
    }, `emr.columns.${tableName}`);
    tableColumnsCache.set(tableName, promise);
  }

  try {
    return await promise;
  } catch (error) {
    tableColumnsCache.delete(tableName);
    throw error;
  }
}

function optionalColumn(
  columns: Set<string>,
  alias: string,
  column: string,
): string {
  return columns.has(column.toLowerCase()) ? `${alias}.${column}` : "NULL";
}

function asDate(value: string | Date | null) {
  if (!value) return null;
  if (value instanceof Date) {
    return [
      value.getFullYear(),
      String(value.getMonth() + 1).padStart(2, "0"),
      String(value.getDate()).padStart(2, "0"),
    ].join("-");
  }
  return String(value).slice(0, 10);
}

function asNumber(value: number | string | null) {
  if (value === null || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function asBoolean(value: number | string | boolean | null) {
  return value === 1 || value === "1" || value === "Y" || value === true;
}

function asNullableBoolean(value: number | string | null) {
  if (value === null || value === "") return null;
  return asBoolean(value);
}

function asText(value: string | number | null | undefined) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text || null;
}

function asPhone(value: string | number | null | undefined) {
  const text = asText(value);
  return text && text !== "-" ? text : null;
}

function classifyServiceShift(value: string | null) {
  if (!value) return null;
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return null;
  const totalMinutes = hours * 60 + minutes;
  return totalMinutes >= 8 * 60 && totalMinutes < 16 * 60
    ? "ในเวลา"
    : "นอกเวลา";
}

function calculateAge(birthDate: string | null) {
  if (!birthDate) return null;
  const [birthYear, birthMonth, birthDay] = birthDate.split("-").map(Number);
  if (!birthYear || !birthMonth || !birthDay) return null;

  const todayParts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Bangkok",
  })
    .formatToParts(new Date())
    .reduce<Record<string, number>>((parts, part) => {
      if (part.type !== "literal") parts[part.type] = Number(part.value);
      return parts;
    }, {});

  const todayYear = todayParts.year;
  const todayMonth = todayParts.month;
  const todayDay = todayParts.day;
  if (!todayYear || !todayMonth || !todayDay) return null;

  let totalMonths =
    (todayYear - birthYear) * 12 + (todayMonth - birthMonth);
  if (todayDay < birthDay) totalMonths -= 1;
  if (totalMonths < 0) return null;

  const anchorMonthIndex = birthMonth - 1 + totalMonths;
  const anchorYear = birthYear + Math.floor(anchorMonthIndex / 12);
  const anchorMonth = ((anchorMonthIndex % 12) + 12) % 12;
  const anchorDay = Math.min(
    birthDay,
    new Date(Date.UTC(anchorYear, anchorMonth + 1, 0)).getUTCDate(),
  );
  const days = Math.floor(
    (Date.UTC(todayYear, todayMonth - 1, todayDay) -
      Date.UTC(anchorYear, anchorMonth, anchorDay)) /
      86_400_000,
  );

  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days,
  };
}

function buildAddress(patient: PatientRow) {
  const parts = [
    asText(patient.addrpart) ? `บ้านเลขที่ ${asText(patient.addrpart)}` : null,
    asText(patient.moopart) ? `หมู่ ${asText(patient.moopart)}` : null,
    asText(patient.road) ? `ถนน${asText(patient.road)}` : null,
    asText(patient.thai_address),
    asText(patient.po_code),
  ].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(" ") : null;
}

export async function findPatientMatches(
  query: string,
): Promise<PatientSearchMatch[]> {
  const normalizedQuery = query.trim();
  const isCid = /^\d{13}$/.test(normalizedQuery);
  const isHn = /^\d{1,20}$/.test(normalizedQuery) && !isCid;
  const escaped = normalizedQuery.replace(/[=%_]/g, "=$&");
  const searchTerm = `%${escaped}%`;

  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<PatientSearchRow[]>(
      isCid
        ? `SELECT p.hn,
                  TRIM(CONCAT(COALESCE(p.pname, ''), COALESCE(p.fname, ''), ' ', COALESCE(p.lname, ''))) AS name,
                  sx.name AS sex_name,
                  DATE_FORMAT(p.birthday, '%Y-%m-%d') AS birthday,
                  p.hometel,
                  p.informtel
             FROM patient p
             LEFT JOIN sex sx ON CAST(sx.code AS CHAR) = CAST(p.sex AS CHAR)
            WHERE TRIM(p.cid) = ?
            LIMIT 20`
        : isHn
          ? `SELECT p.hn,
                    TRIM(CONCAT(COALESCE(p.pname, ''), COALESCE(p.fname, ''), ' ', COALESCE(p.lname, ''))) AS name,
                    sx.name AS sex_name,
                    DATE_FORMAT(p.birthday, '%Y-%m-%d') AS birthday,
                    p.hometel,
                    p.informtel
               FROM patient p
               LEFT JOIN sex sx ON CAST(sx.code AS CHAR) = CAST(p.sex AS CHAR)
              WHERE p.hn = ?
              LIMIT 20`
          : `SELECT p.hn,
                    TRIM(CONCAT(COALESCE(p.pname, ''), COALESCE(p.fname, ''), ' ', COALESCE(p.lname, ''))) AS name,
                    sx.name AS sex_name,
                    DATE_FORMAT(p.birthday, '%Y-%m-%d') AS birthday,
                    p.hometel,
                    p.informtel
               FROM patient p
               LEFT JOIN sex sx ON CAST(sx.code AS CHAR) = CAST(p.sex AS CHAR)
              WHERE CONCAT_WS(' ', p.pname, p.fname, p.lname) LIKE ? ESCAPE '='
                 OR p.fname LIKE ? ESCAPE '='
                 OR p.lname LIKE ? ESCAPE '='
              ORDER BY CASE
                         WHEN CONCAT_WS(' ', p.pname, p.fname, p.lname) = ? THEN 0
                         WHEN p.fname = ? OR p.lname = ? THEN 1
                         WHEN p.fname LIKE ? ESCAPE '=' OR p.lname LIKE ? ESCAPE '=' THEN 2
                         ELSE 3
                       END,
                       p.fname, p.lname, p.hn
              LIMIT 50`,
      isCid || isHn
        ? [normalizedQuery]
        : [
            searchTerm,
            searchTerm,
            searchTerm,
            normalizedQuery,
            normalizedQuery,
            normalizedQuery,
            `${escaped}%`,
            `${escaped}%`,
          ],
    );

    return rows.map<PatientSearchMatch>((row) => ({
      hn: String(row.hn),
      name: asText(row.name) ?? "ไม่ระบุชื่อ",
      sex: asText(row.sex_name),
      birthDate: asDate(row.birthday),
      phone: asPhone(row.hometel) ?? asPhone(row.informtel),
    }));
  }, "emr.find-matches");
}

function createVisitDetails(vns: string[]) {
  return Object.fromEntries(
    vns.map((vn) => [
      vn,
      { screening: null, labs: [], xrays: [], diagnoses: [] },
    ]),
  ) as Record<string, PatientVisitDetail>;
}

async function fetchVisitDetails(
  connection: PoolConnection,
  vns: string[],
  xrayColumns: Set<string>,
) {
  const details = createVisitDetails(vns);
  if (!vns.length) return details;

  const placeholders = vns.map(() => "?").join(", ");
  const xrayRequestDate = optionalColumn(xrayColumns, "xr", "request_date");
  const xrayRequestTime = optionalColumn(xrayColumns, "xr", "request_time");
  const xrayExaminedDate = optionalColumn(xrayColumns, "xr", "examined_date");
  const xrayExaminedTime = optionalColumn(xrayColumns, "xr", "examined_time");
  const xrayOrderDatetime = optionalColumn(xrayColumns, "xr", "order_datetime");
  const xrayReportDate = optionalColumn(xrayColumns, "xr", "report_date");
  const xrayReportTime = optionalColumn(xrayColumns, "xr", "report_time");
  const xrayConfirmReadDate = optionalColumn(
    xrayColumns,
    "xr",
    "confirm_read_date",
  );
  const xrayConfirmReadTime = optionalColumn(
    xrayColumns,
    "xr",
    "confirm_read_time",
  );
  const xrayConfirmRadiologyDate = optionalColumn(
    xrayColumns,
    "xr",
    "confirm_radiology_date",
  );
  const xrayConfirmRadiologyTime = optionalColumn(
    xrayColumns,
    "xr",
    "confirm_radiology_time",
  );
  const xrayOrderDateExpression = `COALESCE(${xrayExaminedDate}, ${xrayRequestDate}, ${xrayOrderDatetime})`;
  const xrayReportDateExpression = `COALESCE(${xrayReportDate}, ${xrayConfirmReadDate}, ${xrayConfirmRadiologyDate})`;

  const [screeningRows] = await connection.execute<ScreeningRow[]>(
    `SELECT o.vn,
            DATE_FORMAT(o.vstdate, '%Y-%m-%d') AS visit_date,
            TIME_FORMAT(o.vsttime, '%H:%i') AS visit_time,
            NULLIF(TRIM(s.name), '') AS specialty,
            pt.name AS coverage,
            os.bw AS weight,
            os.height,
            os.bmi,
            os.bps,
            os.bpd,
            os.pulse,
            os.temperature,
            os.rr,
            NULLIF(TRIM(d.name), '') AS examining_doctor,
            os.cc,
            os.pe
       FROM ovst o
       LEFT JOIN opdscreen os ON os.vn = o.vn
       LEFT JOIN pttype pt ON pt.pttype = o.pttype
       LEFT JOIN spclty s ON s.spclty = o.spclty
       LEFT JOIN doctor d ON d.code = o.doctor
      WHERE o.vn IN (${placeholders})`,
    vns,
  );

  const [historyRows] = await connection
    .execute<HistoryTakerRow[]>(
      `SELECT h.vn,
              NULLIF(TRIM(ou.name), '') AS history_taker,
              h.entry_datetime,
              h.opdscreen_cc_history_id AS history_id
         FROM opdscreen_cc_history h
         LEFT JOIN opduser ou ON ou.loginname = h.staff
        WHERE h.vn IN (${placeholders})
          AND NULLIF(TRIM(h.staff), '') IS NOT NULL
        ORDER BY h.vn, h.entry_datetime DESC, h.opdscreen_cc_history_id DESC
        LIMIT 100`,
      vns,
    )
    .catch(() => [[] as HistoryTakerRow[]]);

  const [screenDoctorRows] = await connection
    .execute<ScreenDoctorRow[]>(
      `SELECT sd.vn,
              COALESCE(NULLIF(TRIM(ou.name), ''), NULLIF(TRIM(sd.staff), '')) AS history_taker
         FROM screen_doctor sd
         LEFT JOIN opduser ou ON ou.loginname = sd.staff
        WHERE sd.vn IN (${placeholders})
        ORDER BY sd.vn
        LIMIT 100`,
      vns,
    )
    .catch(() => [[] as ScreenDoctorRow[]]);

  const [labRows] = await connection.execute<LabRow[]>(
    `SELECT lh.vn,
            CONCAT(lh.lab_order_number, ':', lo.lab_items_code) AS id,
            COALESCE(NULLIF(TRIM(lo.lab_items_name_ref), ''), NULLIF(TRIM(li.lab_items_name), ''), 'ไม่ระบุชื่อรายการ') AS name,
            NULLIF(TRIM(lo.lab_order_result), '') AS result,
            NULLIF(TRIM(li.lab_items_unit), '') AS unit,
            COALESCE(NULLIF(TRIM(lo.lab_items_normal_value_ref), ''), NULLIF(TRIM(li.lab_items_normal_value), '')) AS normal_value,
            lo.abnormal_result AS abnormal,
            lo.critical_result AS critical,
            lo.confirm AS confirmed
       FROM lab_head lh
       INNER JOIN lab_order lo ON lo.lab_order_number = lh.lab_order_number
       LEFT JOIN lab_items li ON li.lab_items_code = lo.lab_items_code
      WHERE lh.vn IN (${placeholders})
        AND NULLIF(TRIM(lo.lab_order_result), '') IS NOT NULL
      ORDER BY lh.lab_order_number DESC, li.display_order, lo.lab_items_code
      LIMIT 2000`,
    vns,
  );

  const [xrayRows] = await connection
    .execute<XrayRow[]>(
      `SELECT xr.vn,
              COALESCE(
                NULLIF(TRIM(xr.hos_guid), ''),
                CONCAT(
                  COALESCE(xr.xn, 0),
                  ':',
                  COALESCE(xr.xray_items_code, 0),
                  ':',
                  COALESCE(DATE_FORMAT(${xrayRequestDate}, '%Y-%m-%d'), '')
                )
              ) AS id,
              COALESCE(
                NULLIF(TRIM(xi.xray_items_name), ''),
                NULLIF(TRIM(xr.xray_note), ''),
                'ไม่ระบุชื่อรายการ'
              ) AS name,
              NULLIF(TRIM(d.name), '') AS request_doctor_name,
              DATE_FORMAT(${xrayOrderDateExpression}, '%Y-%m-%d') AS order_date,
              COALESCE(
                TIME_FORMAT(${xrayRequestTime}, '%H:%i'),
                TIME_FORMAT(${xrayOrderDatetime}, '%H:%i')
              ) AS order_time,
              TIME_FORMAT(${xrayExaminedTime}, '%H:%i') AS examined_time,
              DATE_FORMAT(${xrayReportDateExpression}, '%Y-%m-%d') AS report_date,
              COALESCE(
                TIME_FORMAT(${xrayReportTime}, '%H:%i'),
                TIME_FORMAT(${xrayConfirmReadTime}, '%H:%i'),
                TIME_FORMAT(${xrayConfirmRadiologyTime}, '%H:%i')
              ) AS report_time,
              NULLIF(TRIM(xr.report_text), '') AS report,
              COALESCE(xr.confirm, 0) AS confirmed,
              xr.normal AS normal
         FROM xray_report xr
         LEFT JOIN xray_items xi ON xi.xray_items_code = xr.xray_items_code
         LEFT JOIN doctor d ON d.code = xr.request_doctor
        WHERE xr.vn IN (${placeholders})
        ORDER BY ${xrayOrderDateExpression} DESC, xr.xn DESC, xr.xray_items_code
        LIMIT 1000`,
      vns,
    )
    .catch(() => [[] as XrayRow[]]);

  const [diagnosisRows] = await connection.execute<DiagnosisRow[]>(
    `SELECT od.vn,
            CONCAT(od.vn, ':', od.icd10, ':', COALESCE(od.diag_no, 0)) AS id,
            od.icd10 AS code,
            COALESCE(NULLIF(TRIM(icd.tname), ''), NULLIF(TRIM(icd.name), '')) AS name,
            od.diagtype AS diagnosis_type
       FROM ovstdiag od
       LEFT JOIN icd101 icd ON icd.code = od.icd10
      WHERE od.vn IN (${placeholders})
      ORDER BY od.vn DESC, od.diag_no, od.icd10
      LIMIT 1000`,
    vns,
  );

  const historyTakerByVn = new Map<string, string>();
  for (const row of historyRows) {
    const vn = String(row.vn).trim();
    const name = asText(row.history_taker);
    if (vn && name && !historyTakerByVn.has(vn)) {
      historyTakerByVn.set(vn, name);
    }
  }
  for (const row of screenDoctorRows) {
    const vn = String(row.vn).trim();
    const name = asText(row.history_taker);
    if (vn && name && !historyTakerByVn.has(vn)) {
      historyTakerByVn.set(vn, name);
    }
  }

  for (const row of screeningRows) {
    const detail = details[String(row.vn).trim()];
    if (!detail) continue;
    detail.screening = {
      visitDate: asDate(row.visit_date),
      visitTime: asText(row.visit_time),
      specialty: asText(row.specialty),
      coverage: asText(row.coverage),
      weight: asNumber(row.weight),
      height: asNumber(row.height),
      bmi: asNumber(row.bmi),
      systolicBloodPressure: asNumber(row.bps),
      diastolicBloodPressure: asNumber(row.bpd),
      pulse: asNumber(row.pulse),
      temperature: asNumber(row.temperature),
      respiratoryRate: asNumber(row.rr),
      examiningDoctor: asText(row.examining_doctor),
      historyTaker: historyTakerByVn.get(String(row.vn).trim()) ?? null,
      serviceShift: classifyServiceShift(asText(row.visit_time)),
      chiefComplaint: asText(row.cc),
      physicalExam: asText(row.pe),
    };
  }

  for (const row of labRows) {
    const detail = details[String(row.vn).trim()];
    if (!detail) continue;
    detail.labs.push({
      id: asText(row.id) ?? `lab:${row.vn}:${detail.labs.length}`,
      name: asText(row.name) ?? "ไม่ระบุชื่อรายการ",
      result: asText(row.result),
      unit: asText(row.unit),
      normalValue: asText(row.normal_value),
      abnormal: asBoolean(row.abnormal),
      critical: asBoolean(row.critical),
      confirmed: asBoolean(row.confirmed),
    });
  }

  for (const row of xrayRows) {
    const detail = details[String(row.vn).trim()];
    if (!detail) continue;
    detail.xrays.push({
      id: String(row.id),
      name: asText(row.name) ?? "ไม่ระบุชื่อรายการ",
      requestDoctorName: asText(row.request_doctor_name),
      orderDate: asDate(row.order_date),
      orderTime: asText(row.order_time),
      examinedTime: asText(row.examined_time),
      reportDate: asDate(row.report_date),
      reportTime: asText(row.report_time),
      report: asText(row.report),
      confirmed: asBoolean(row.confirmed),
      normal: asNullableBoolean(row.normal),
    });
  }

  for (const row of diagnosisRows) {
    const detail = details[String(row.vn).trim()];
    const code = asText(row.code);
    if (!detail || !code) continue;
    detail.diagnoses.push({
      id: String(row.id),
      code,
      name: asText(row.name),
      type: asText(row.diagnosis_type),
    });
  }

  return details;
}

export async function getPatientEmr(
  hn: string,
): Promise<PatientEmrData | null> {
  const [opitemreceColumns, xrayColumns, drugitemColumns] = await Promise.all([
    getTableColumns("opitemrece"),
    getTableColumns("xray_report"),
    getTableColumns("drugitems"),
  ]);

  return readHosxp(async (connection) => {
    const [patients] = await connection.execute<PatientRow[]>(
      `SELECT p.hn,
              TRIM(CONCAT(COALESCE(p.pname, ''), COALESCE(p.fname, ''), ' ', COALESCE(p.lname, ''))) AS name,
              CASE WHEN CHAR_LENGTH(TRIM(p.cid)) >= 4 THEN RIGHT(TRIM(p.cid), 4) ELSE NULL END AS cid_last_four,
              sx.name AS sex_name,
              DATE_FORMAT(p.birthday, '%Y-%m-%d') AS birthday,
              p.hometel,
              p.informtel,
              p.addrpart,
              p.moopart,
              p.road,
              ta.full_name AS thai_address,
              COALESCE(NULLIF(TRIM(p.po_code), ''), NULLIF(TRIM(ta.pocode), '')) AS po_code
         FROM patient p
         LEFT JOIN sex sx ON CAST(sx.code AS CHAR) = CAST(p.sex AS CHAR)
         LEFT JOIN thaiaddress ta
           ON ta.addressid = CONCAT(COALESCE(p.chwpart, ''), COALESCE(p.amppart, ''), COALESCE(p.tmbpart, ''))
        WHERE p.hn = ?
        LIMIT 1`,
      [hn],
    );
    const patient = patients[0];
    if (!patient) return null;

    const [recentVisitRows] = await connection.execute<RecentVisitRow[]>(
      `SELECT o.vn,
              DATE_FORMAT(o.vstdate, '%Y-%m-%d') AS visit_date
         FROM ovst o
        WHERE o.hn = ?
          AND o.vn IS NOT NULL
          AND o.vn <> ''
        ORDER BY o.vstdate DESC, o.vsttime DESC, o.vn DESC
        LIMIT 10`,
      [hn],
    );

    const recentVisits = recentVisitRows
      .map((row) => ({
        vn: String(row.vn).trim(),
        date: asDate(row.visit_date),
      }))
      .filter(
        (visit): visit is { vn: string; date: string } =>
          Boolean(visit.vn && visit.date),
      );
    const recentVns = recentVisits.map((visit) => visit.vn);
    const visitPlaceholders = recentVns.map(() => "?").join(", ");
    const visitFilter = recentVns.length
      ? `oi.vn IN (${visitPlaceholders})`
      : "1 = 0";

    const hasCancelDate = opitemreceColumns.has("canceldate");
    const stoppedMedicationSql = hasCancelDate
      ? `
        UNION ALL

       SELECT CONCAT('stopped:', oi.vn, ':', oi.icode, ':', oi.canceldate) AS id,
              oi.vn,
              DATE_FORMAT(oi.canceldate, '%Y-%m-%d') AS event_date,
              'stopped-medication' AS event_type,
              TRIM(CONCAT(COALESCE(d.name, 'ไม่ทราบชื่อยา'), ' ', COALESCE(d.strength, ''))) AS title,
              'หยุดยา / ยกเลิกรายการ' AS detail,
              oi.icode,
              oi.qty AS quantity,
              0 AS alert
         FROM opitemrece oi
         INNER JOIN drugitems d ON d.icode = oi.icode
         WHERE oi.hn = ?
           AND ${visitFilter}
           AND oi.canceldate IS NOT NULL
           AND d.icode IS NOT NULL`
      : "";

    const patientEmrSql = `
      SELECT CONCAT('medication:', oi.vn, ':', oi.icode, ':', oi.rxdate, ':', COALESCE(oi.rxtime, '')) AS id,
             oi.vn,
             DATE_FORMAT(oi.rxdate, '%Y-%m-%d') AS event_date,
             'medication' AS event_type,
             TRIM(CONCAT(COALESCE(d.name, 'ไม่ทราบชื่อยา'), ' ', COALESCE(d.strength, ''))) AS title,
             CONCAT('จำนวนที่สั่ง: ', COALESCE(CAST(oi.qty AS CHAR), 'ไม่ระบุ')) AS detail,
             oi.icode,
             oi.qty AS quantity,
             0 AS alert
        FROM opitemrece oi
        INNER JOIN drugitems d ON d.icode = oi.icode
       WHERE oi.hn = ?
         AND ${visitFilter}
         AND d.icode IS NOT NULL
      ${stoppedMedicationSql}

      UNION ALL

      SELECT CONCAT('adr:', a.patient_adr_id) AS id,
             NULL AS vn,
             DATE_FORMAT(COALESCE(a.report_date, a.adverse_effect_date), '%Y-%m-%d') AS event_date,
             'adr' AS event_type,
             CONCAT('เกิด ADR: ', COALESCE(NULLIF(TRIM(a.adverse_effect), ''), 'ไม่ระบุอาการ')) AS title,
             CONCAT('ยาที่สงสัย: ', COALESCE(NULLIF(TRIM(a.medication_list), ''), 'ไม่ระบุ')) AS detail,
             NULL AS icode,
             NULL AS quantity,
             1 AS alert
        FROM patient_adr a
       WHERE a.hn = ?
         AND COALESCE(a.report_date, a.adverse_effect_date) >= DATE_SUB(CURDATE(), INTERVAL 1 YEAR)

      UNION ALL

      SELECT CONCAT('allergy:', a.opd_allergy_id) AS id,
             NULL AS vn,
             DATE_FORMAT(COALESCE(a.report_date, CURDATE()), '%Y-%m-%d') AS event_date,
             'allergy' AS event_type,
             CONCAT('ประวัติแพ้ยา: ', COALESCE(NULLIF(TRIM(a.agent), ''), 'ไม่ระบุสารก่อแพ้')) AS title,
             COALESCE(NULLIF(TRIM(a.symptom), ''), 'มีประวัติแพ้ยาในระบบ') AS detail,
             NULL AS icode,
             NULL AS quantity,
             1 AS alert
        FROM opd_allergy a
       WHERE a.hn = ?

       ORDER BY event_date DESC, id DESC
       LIMIT 2000`;

    const [rows] = await connection.execute<PatientEmrSourceRow[]>(
      patientEmrSql,
      hasCancelDate
        ? [hn, ...recentVns, hn, ...recentVns, hn, hn]
        : [hn, ...recentVns, hn, hn],
    );

    const visitsByVn = new Map<string, PatientEmrVisit>();
    const safetySignals: PatientEmrSafetySignal[] = [];

    for (const visit of recentVisits) {
      visitsByVn.set(visit.vn, {
        id: `medication-vn:${visit.vn}`,
        date: visit.date,
        title: `VN ${visit.vn}`,
        detail: "",
        vn: visit.vn,
        medications: [],
      });
    }

    for (const row of rows) {
      const date = asDate(row.event_date);
      if (!date) continue;

      const vn = row.vn === null ? "" : String(row.vn).trim();
      if (
        (row.event_type === "medication" ||
          row.event_type === "stopped-medication") &&
        vn
      ) {
        const medication = {
          id:
            asText(row.id) ??
            `medication:${vn}:${visitsByVn.get(vn)?.medications.length ?? 0}`,
          type: row.event_type,
          title: row.title?.trim() || "ไม่ระบุชื่อยา",
          detail: row.detail?.trim() || "",
          icode: asText(row.icode),
          quantity: asNumber(row.quantity),
          drugProfile: null as PatientEmrDrugProfile | null,
        };
        const visit = visitsByVn.get(vn);
        if (visit) {
          if (!visit.medications.some((item) => item.id === medication.id)) {
            visit.medications.push(medication);
          }
          if (date > visit.date) visit.date = date;
        } else {
          visitsByVn.set(vn, {
            id: `medication-vn:${vn}`,
            date,
            title: `VN ${vn}`,
            detail: "",
            vn,
            medications: [medication],
          });
        }
        continue;
      }

      if (row.event_type !== "adr" && row.event_type !== "allergy") {
        continue;
      }

      safetySignals.push({
        id: asText(row.id) ?? `${row.event_type}:${date}:${safetySignals.length}`,
        date,
        type: row.event_type,
        title: row.title?.trim() || "ข้อมูลเฝ้าระวัง",
        detail: row.detail?.trim() || "",
        alert: asBoolean(row.alert),
      });
    }

    const medicationIcodes = [
      ...new Set(
        [...visitsByVn.values()]
          .flatMap((visit) => visit.medications)
          .map((medication) => asText(medication.icode))
          .filter((icode): icode is string => Boolean(icode)),
      ),
    ];

    if (medicationIcodes.length) {
      const icodePlaceholders = medicationIcodes.map(() => "?").join(", ");
      const [drugRows] = await connection
        .execute<DrugitemRow[]>(
          `SELECT d.icode,
                  ${optionalColumn(drugitemColumns, "d", "name")} AS name,
                  ${optionalColumn(drugitemColumns, "d", "generic_name")} AS generic_name,
                  ${optionalColumn(drugitemColumns, "d", "strength")} AS strength,
                  ${optionalColumn(drugitemColumns, "d", "units")} AS units,
                  ${optionalColumn(drugitemColumns, "d", "packqty")} AS packqty,
                  ${optionalColumn(drugitemColumns, "d", "dosageform")} AS dosageform,
                  ${optionalColumn(drugitemColumns, "d", "istatus")} AS istatus,
                  ${optionalColumn(drugitemColumns, "d", "ttmt_code")} AS ttmt_code,
                  ${optionalColumn(drugitemColumns, "d", "therapeutic")} AS therapeutic,
                  ${optionalColumn(drugitemColumns, "d", "did")} AS did,
                  ${optionalColumn(drugitemColumns, "d", "drugnote")} AS drugnote,
                  ${optionalColumn(drugitemColumns, "d", "sks_drug_code")} AS sks_drug_code,
                  ${optionalColumn(drugitemColumns, "d", "tpu_code_list")} AS tpu_code_list,
                  ${optionalColumn(drugitemColumns, "d", "unitprice")} AS unitprice,
                  ${optionalColumn(drugitemColumns, "d", "ipd_price")} AS ipd_price,
                  ${optionalColumn(drugitemColumns, "d", "price2")} AS price2,
                  ${optionalColumn(drugitemColumns, "d", "price3")} AS price3,
                  ${optionalColumn(drugitemColumns, "d", "ipd_price2")} AS ipd_price2,
                  ${optionalColumn(drugitemColumns, "d", "ipd_price3")} AS ipd_price3
             FROM drugitems d
            WHERE TRIM(d.icode) IN (${icodePlaceholders})`,
          medicationIcodes,
        )
        .catch(() => [[] as DrugitemRow[]]);

      const catalogByIcode = new Map<string, PatientEmrDrugProfile>();
      for (const item of drugRows) {
        const key = asText(item.icode);
        if (!key) continue;
        catalogByIcode.set(key, {
          icode: key,
          name: asText(item.name) ?? key,
          genericName: asText(item.generic_name),
          strength: asText(item.strength),
          units: asText(item.units),
          packQuantity: asText(item.packqty),
          dosageform: asText(item.dosageform),
          istatus: asText(item.istatus),
          ttmtCode: asText(item.ttmt_code),
          therapeutic: asText(item.therapeutic),
          did: asText(item.did),
          drugnote: asText(item.drugnote),
          sksDrugCode: asText(item.sks_drug_code),
          tpuCodeList: asText(item.tpu_code_list),
          unitprice: asText(item.unitprice),
          ipdPrice: asText(item.ipd_price),
          price2: asText(item.price2),
          price3: asText(item.price3),
          ipdPrice2: asText(item.ipd_price2),
          ipdPrice3: asText(item.ipd_price3),
        });
      }

      for (const visit of visitsByVn.values()) {
        for (const medication of visit.medications) {
          if (!medication.icode) continue;
          medication.drugProfile = catalogByIcode.get(medication.icode) ?? null;
        }
      }
    }

    for (const visit of visitsByVn.values()) {
      visit.detail = visit.medications.length
        ? `${visit.medications.length} รายการยา`
        : "ไม่มีรายการยาใน VN นี้";
    }

    const visits = [...visitsByVn.values()].sort(
      (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
    );
    safetySignals.sort(
      (a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id),
    );

    const visitDetails = await fetchVisitDetails(
      connection,
      [...visitsByVn.keys()],
      xrayColumns,
    );

    const birthDate = asDate(patient.birthday);
    const patientSummary: PatientEmrPatient = {
      hn: String(patient.hn),
      name: patient.name?.trim() || "ไม่ระบุชื่อ",
      cidMasked: patient.cid_last_four
        ? `•••••••••${patient.cid_last_four}`
        : null,
      sex: asText(patient.sex_name),
      birthDate,
      age: calculateAge(birthDate),
      phone: asPhone(patient.hometel) ?? asPhone(patient.informtel),
      address: buildAddress(patient),
    };

    return {
      patient: patientSummary,
      visits,
      safetySignals,
      visitDetails,
    };
  }, "emr.patient-record");
}
