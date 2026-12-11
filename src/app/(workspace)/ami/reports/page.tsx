import { amiQueryConfig, amiReportCopy } from "@/features/ami/config";
import { RegistryReports } from "@/features/registry/components/registry-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "รายงานผู้ป่วยหัวใจขาดเลือดเฉียบพลัน",
};

export default async function AmiReportsPage({
  searchParams,
}: PageProps<"/ami/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={amiQueryConfig}
      reportPath={amiReportCopy.reportPath}
      heading={amiReportCopy.heading}
      rpstChartTitle={amiReportCopy.rpstChartTitle}
      rpstDescription={amiReportCopy.rpstDescription}
      cohortDescription={amiReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
