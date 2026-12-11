import { acsQueryConfig, acsReportCopy } from "@/features/acs/config";
import { RegistryReports } from "@/features/registry/components/registry-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "รายงานผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลัน",
};

export default async function AcsReportsPage({
  searchParams,
}: PageProps<"/acs/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={acsQueryConfig}
      reportPath={acsReportCopy.reportPath}
      heading={acsReportCopy.heading}
      rpstChartTitle={acsReportCopy.rpstChartTitle}
      rpstDescription={acsReportCopy.rpstDescription}
      cohortDescription={acsReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
