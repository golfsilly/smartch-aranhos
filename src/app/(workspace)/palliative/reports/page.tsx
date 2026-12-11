import { PalliativeReports } from "@/features/palliative/components/palliative-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "รายงาน Palliative Care" };

export default async function PalliativeReportsPage({ searchParams }: PageProps<"/palliative/reports">) {
  await requireSession();
  return <PalliativeReports filters={await searchParams} />;
}
