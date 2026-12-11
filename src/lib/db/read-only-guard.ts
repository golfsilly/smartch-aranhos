import "server-only";

import type { PoolConnection } from "mysql2/promise";

const ALLOWED_LEADING_STATEMENT =
  /^(?:SELECT|WITH|SHOW|DESCRIBE|DESC|EXPLAIN)\b/i;

const FORBIDDEN_READ_ONLY_CLAUSES =
  /\b(?:INTO\s+(?:OUTFILE|DUMPFILE)|FOR\s+(?:UPDATE|SHARE)|LOCK\s+IN\s+SHARE\s+MODE|INSERT\s+INTO|DELETE\s+FROM|REPLACE\s+INTO|TRUNCATE\s+TABLE|DROP\s+(?:TABLE|DATABASE|SCHEMA|VIEW|INDEX|TRIGGER|PROCEDURE|FUNCTION|EVENT|USER)|ALTER\s+(?:TABLE|DATABASE|SCHEMA|VIEW|PROCEDURE|FUNCTION|EVENT|USER)|CREATE\s+(?:TABLE|DATABASE|SCHEMA|VIEW|INDEX|TRIGGER|PROCEDURE|FUNCTION|EVENT|USER)|GRANT\s+|REVOKE\s+|LOAD\s+DATA|CALL\s+)\b/i;

function stripSqlStringsAndComments(sql: string): string {
  let out = "";
  let i = 0;
  const len = sql.length;

  while (i < len) {
    const ch = sql[i];
    const next = sql[i + 1];

    // Block comment /* ... */
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < len && !(sql[i] === "*" && sql[i + 1] === "/")) i += 1;
      i += 2;
      out += " ";
      continue;
    }

    // Line comment -- ... or # ...
    if ((ch === "-" && next === "-") || ch === "#") {
      while (i < len && sql[i] !== "\n") i += 1;
      out += " ";
      continue;
    }

    // Quoted string or backtick identifier
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      i += 1;
      while (i < len) {
        if (sql[i] === "\\") {
          i += 2;
          continue;
        }
        if (sql[i] === quote) {
          if (sql[i + 1] === quote) {
            i += 2;
            continue;
          }
          i += 1;
          break;
        }
        i += 1;
      }
      out += " ";
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function extractSqlText(input: unknown): string {
  if (typeof input === "string") return input;
  if (
    input &&
    typeof input === "object" &&
    "sql" in input &&
    typeof (input as { sql?: unknown }).sql === "string"
  ) {
    return (input as { sql: string }).sql;
  }
  throw new Error("HIS database allows read-only SQL queries only.");
}

export function assertReadOnlySql(input: unknown): void {
  const rawSql = extractSqlText(input);
  const cleaned = stripSqlStringsAndComments(rawSql)
    .trim()
    .replace(/;+\s*$/, "");

  if (!cleaned) {
    throw new Error("Empty SQL statement is not allowed on read-only HIS database.");
  }

  // Block multi-statement queries
  if (cleaned.includes(";")) {
    throw new Error("Multiple SQL statements are blocked on read-only HIS database.");
  }

  if (!ALLOWED_LEADING_STATEMENT.test(cleaned)) {
    throw new Error("Write or mutating SQL statements are strictly blocked on HIS database.");
  }

  if (FORBIDDEN_READ_ONLY_CLAUSES.test(cleaned)) {
    throw new Error("Mutating or locking SQL clauses are strictly blocked on HIS database.");
  }
}

export async function enforceMySqlReadOnlySession(
  connection: Pick<PoolConnection, "query">,
): Promise<void> {
  try {
    await connection.query("SET SESSION transaction_read_only = 1");
  } catch {
    try {
      await connection.query("SET SESSION tx_read_only = 1");
    } catch {
      // Fall through to START TRANSACTION READ ONLY below
    }
  }
  await connection.query("START TRANSACTION READ ONLY");
}

const blockedMethods = new Set([
  "commit",
  "beginTransaction",
  "changeUser",
  "prepare",
]);

export function createReadOnlyConnection(
  connection: PoolConnection,
): PoolConnection {
  return new Proxy(connection, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && blockedMethods.has(prop)) {
        return () => {
          throw new Error(
            `Method "${prop}" is disabled on read-only HIS database connections.`,
          );
        };
      }

      if (prop === "query" || prop === "execute") {
        const fn = Reflect.get(target, prop, target) as (
          ...args: unknown[]
        ) => unknown;
        return (sqlOrOptions: unknown, ...rest: unknown[]) => {
          assertReadOnlySql(sqlOrOptions);
          return fn.call(target, sqlOrOptions, ...rest);
        };
      }

      const value = Reflect.get(target, prop, receiver);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
