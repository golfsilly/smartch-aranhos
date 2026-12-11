import { KpiView } from "@/features/kpi/components/kpi-view";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "รายงาน KPI สุขภาพชุมชน",
};

export default async function KpiPage() {
  await requireSession();

  return <KpiView />;
}
