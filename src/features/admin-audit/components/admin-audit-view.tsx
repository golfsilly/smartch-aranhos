import { requireAdminSession } from "@/lib/auth/session";
import { getAdminAuditDashboardData } from "../queries";
import { AdminAuditDashboard } from "./admin-audit-dashboard";

export async function AdminAuditView() {
  await requireAdminSession();
  const data = await getAdminAuditDashboardData();
  return <AdminAuditDashboard data={data} />;
}
