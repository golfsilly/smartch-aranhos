import { getPalliativeHealthCenters } from "@/features/palliative/queries";
import { logDataAccess } from "@/lib/audit/access-log";
import { requireSession } from "@/lib/auth/session";
import { getDefaultFiscalRange, getEclaimGapData } from "../queries";
import { EclaimGapDashboard } from "./eclaim-gap-dashboard";

export async function EclaimGapView() {
  const session = await requireSession();
  const { startDate, endDate, today } = getDefaultFiscalRange();

  const [initialData, healthCenters] = await Promise.all([
    getEclaimGapData({
      startDate,
      endDate,
      healthCenterId: "all",
      status: "all",
    }),
    getPalliativeHealthCenters(),
  ]);

  void logDataAccess({
    action: "eclaim_gap_view",
    resource: "eclaim-gap",
    detail: `เปิดหน้าวิเคราะห์เคสตกหล่น E-Claim (${startDate} ถึง ${endDate} · พบตกหล่น ${initialData.gapPatients}/${initialData.totalServedPatients} ราย)`,
    actor: {
      id: session.user.id,
      name: session.user.name || session.user.email,
      role: session.user.role,
    },
  });

  return (
    <EclaimGapDashboard
      initialData={initialData}
      healthCenters={healthCenters}
      today={today}
      defaultFiscalStart={startDate}
    />
  );
}
