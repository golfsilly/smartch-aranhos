import { getPalliativeHealthCenters } from "@/features/palliative/queries";
import { logDataAccess } from "@/lib/audit/access-log";
import { requireSession } from "@/lib/auth/session";
import { getMissedAppointments, getOverdueHomeVisits } from "../queries";
import { ActionQueueDashboard } from "./action-queue-dashboard";

export async function ActionQueueView() {
  const session = await requireSession();

  const [initialOverdue, initialMissed, healthCenters] = await Promise.all([
    getOverdueHomeVisits({
      registry: "palliative",
      overdueDays: 30,
      lookbackDays: 180,
      healthCenterId: "all",
    }),
    getMissedAppointments({
      lookbackDays: 30,
      scope: "registries",
      healthCenterId: "all",
    }),
    getPalliativeHealthCenters(),
  ]);

  void logDataAccess({
    action: "action_queue_view",
    resource: "action-queue",
    detail: `เปิดคิวติดตามผู้ป่วย (ขาดเยี่ยม ${initialOverdue.totalOverdue} ราย · ขาดนัด ${initialMissed.totalDefaulters} ราย)`,
    actor: {
      id: session.user.id,
      name: session.user.name || session.user.email,
      role: session.user.role,
    },
  });

  return (
    <ActionQueueDashboard
      initialOverdue={initialOverdue}
      initialMissed={initialMissed}
      healthCenters={healthCenters}
    />
  );
}
