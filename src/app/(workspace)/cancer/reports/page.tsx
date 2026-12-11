import { CancerReports } from "@/features/cancer/components/cancer-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "รายงานผู้ป่วยโรคมะเร็ง" };

export default async function CancerReportsPage({
  searchParams,
}: PageProps<"/cancer/reports">) {
  await requireSession();
  return <CancerReports filters={await searchParams} />;
}
