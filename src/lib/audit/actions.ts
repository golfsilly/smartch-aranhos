"use server";

import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { logDataAccess } from "./access-log";

const clientAuditSchema = z.object({
  action: z.enum([
    "export_csv",
    "home_visit_print",
    "eclaim_gap_view",
    "action_queue_view",
  ]),
  resource: z.string().trim().min(1).max(80),
  targetHn: z.string().trim().max(32).optional().nullable(),
  targetLabel: z.string().trim().max(191).optional().nullable(),
  detail: z.string().trim().max(500).optional().nullable(),
});

export type ClientAuditPayload = z.infer<typeof clientAuditSchema>;

export async function recordClientAuditEvent(
  payload: ClientAuditPayload,
): Promise<{ ok: boolean }> {
  const session = await requireSession();
  const parsed = clientAuditSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false };
  }

  await logDataAccess({
    ...parsed.data,
    actor: {
      id: session.user.id,
      name: session.user.name || session.user.email,
      role: session.user.role,
    },
  });

  return { ok: true };
}
