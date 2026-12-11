import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { readHosxp } from "./read";

const patientColumns = "hn, pname, fname, lname, sex, birthday";
const visitColumns = "vn, hn, an, vstdate, vsttime, doctor, main_dep, cur_dep";
const admissionColumns = "an, hn, vn, regdate, regtime, dchdate, dchtime, ward, admdoctor, dch_doctor";

function findOne(sql: string, id: string) {
  return readHosxp(async (connection) => {
    const [rows] = await connection.execute<RowDataPacket[]>(sql, [id]);
    return rows[0] ?? null;
  });
}

function listByHn(table: "ovst" | "ipt", hn: string, page: number, limit: number) {
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isSafeInteger(offset)) {
    throw new Error("Invalid HOSxP pagination.");
  }

  const columns = table === "ovst" ? visitColumns : admissionColumns;
  const order = table === "ovst" ? "vstdate DESC, vsttime DESC, vn DESC" : "regdate DESC, regtime DESC, an DESC";
  return readHosxp(async (connection) => {
    const [[count]] = await connection.execute<(RowDataPacket & { total: number })[]>(
      `SELECT COUNT(*) AS total FROM ${table} WHERE hn = ?`, [hn],
    );
    const [data] = await connection.execute<RowDataPacket[]>(
      `SELECT ${columns} FROM ${table} WHERE hn = ? ORDER BY ${order} LIMIT ? OFFSET ?`,
      [hn, limit, offset],
    );
    return { data, pagination: { page, limit, total: count.total, totalPages: Math.ceil(count.total / limit) } };
  });
}

export const hosxp = {
  async ping() {
    await readHosxp((connection) => connection.query("SELECT 1"));
  },
  getPatient: (hn: string) => findOne(`SELECT ${patientColumns} FROM patient WHERE hn = ? LIMIT 1`, hn),
  getVisit: (vn: string) => findOne(`SELECT ${visitColumns} FROM ovst WHERE vn = ? LIMIT 1`, vn),
  getAdmission: (an: string) => findOne(`SELECT ${admissionColumns} FROM ipt WHERE an = ? LIMIT 1`, an),
  listVisits: (hn: string, page = 1, limit = 20) => listByHn("ovst", hn, page, limit),
  listAdmissions: (hn: string, page = 1, limit = 20) => listByHn("ipt", hn, page, limit),
};
