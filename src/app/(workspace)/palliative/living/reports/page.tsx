import { livingQueryConfig, livingReportCopy } from "@/features/living/config";
import { RegistryReports } from "@/features/registry/components/registry-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "รายงานผู้ป่วยที่ยังมีชีวิต" };

export default async function PalliativeLivingReportsPage({
  searchParams,
}: PageProps<"/palliative/living/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={livingQueryConfig}
      reportPath={livingReportCopy.reportPath}
      heading={livingReportCopy.heading}
      rpstChartTitle={livingReportCopy.rpstChartTitle}
      rpstDescription={livingReportCopy.rpstDescription}
      cohortDescription={livingReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
