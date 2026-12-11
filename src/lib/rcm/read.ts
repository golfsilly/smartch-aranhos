import "server-only";

import type { PoolConnection } from "mysql2/promise";
import { executeTargetRead } from "@/lib/db/pool-manager";

export function getRcmTableRef(tableName: string) {
  return `\`${tableName}\``;
}

export async function readRcm<T>(
  query: (connection: PoolConnection) => Promise<T>,
  operation?: string,
) {
  try {
    const { result } = await executeTargetRead("rcm", query, operation);
    return result;
  } catch {
    throw new Error("RCM E-Claim read failed.");
  }
}
