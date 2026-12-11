import { copdQueryConfig, copdReportCopy } from "@/features/copd/config";
import { RegistryReports } from "@/features/registry/components/registry-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "รายงานผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง",
};

export default async function CopdReportsPage({
  searchParams,
}: PageProps<"/copd/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={copdQueryConfig}
      reportPath={copdReportCopy.reportPath}
      heading={copdReportCopy.heading}
      rpstChartTitle={copdReportCopy.rpstChartTitle}
      rpstDescription={copdReportCopy.rpstDescription}
      cohortDescription={copdReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
