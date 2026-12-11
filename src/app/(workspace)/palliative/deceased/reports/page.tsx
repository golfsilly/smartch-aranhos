import { deceasedQueryConfig, deceasedReportCopy } from "@/features/deceased/config";
import { RegistryReports } from "@/features/registry/components/registry-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "รายงานผู้ป่วยที่เสียชีวิต" };

export default async function PalliativeDeceasedReportsPage({
  searchParams,
}: PageProps<"/palliative/deceased/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={deceasedQueryConfig}
      reportPath={deceasedReportCopy.reportPath}
      heading={deceasedReportCopy.heading}
      rpstChartTitle={deceasedReportCopy.rpstChartTitle}
      rpstDescription={deceasedReportCopy.rpstDescription}
      cohortDescription={deceasedReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
