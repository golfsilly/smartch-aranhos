import "server-only";

import type { PoolConnection } from "mysql2/promise";
import { executeTargetRead } from "@/lib/db/pool-manager";

export async function readHosxp<T>(
  query: (connection: PoolConnection) => Promise<T>,
  operation?: string,
) {
  try {
    const { result } = await executeTargetRead("hosxp", query, operation);
    return result;
  } catch {
    throw new Error("HOSxP read failed.");
  }
}
