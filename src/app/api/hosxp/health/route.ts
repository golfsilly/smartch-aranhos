import { getOptionalSession } from "@/lib/auth/session";
import { executeTargetRead, getTargetRuntimeStatus } from "@/lib/db/pool-manager";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getOptionalSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const startedAt = performance.now();
  try {
    const execution = await executeTargetRead(
      "hosxp",
      async (connection) => {
        await connection.query("SELECT 1");
      },
      "hosxp.health",
    );

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));
    return NextResponse.json(
      {
        connected: true,
        latencyMs,
        mode: execution.mode,
        activeRole: execution.role,
        failoverActive: execution.failoverActive,
        checkedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    const runtime = await getTargetRuntimeStatus("hosxp").catch(() => null);
    return NextResponse.json(
      {
        connected: false,
        latencyMs: null,
        mode: runtime?.mode ?? "slave",
        activeRole: runtime?.activeRole ?? "slave",
        failoverActive: runtime?.failoverActive ?? false,
        checkedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
