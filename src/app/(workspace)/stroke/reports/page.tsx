import { RegistryReports } from "@/features/registry/components/registry-reports";
import { strokeQueryConfig, strokeReportCopy } from "@/features/stroke/config";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "รายงานผู้ป่วยโรคหลอดเลือดสมอง" };

export default async function StrokeReportsPage({
  searchParams,
}: PageProps<"/stroke/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={strokeQueryConfig}
      reportPath={strokeReportCopy.reportPath}
      heading={strokeReportCopy.heading}
      rpstChartTitle={strokeReportCopy.rpstChartTitle}
      rpstDescription={strokeReportCopy.rpstDescription}
      cohortDescription={strokeReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
