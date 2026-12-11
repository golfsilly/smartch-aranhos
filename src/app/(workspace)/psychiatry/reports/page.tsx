import {
  psychiatryQueryConfig,
  psychiatryReportCopy,
} from "@/features/psychiatry/config";
import { RegistryReports } from "@/features/registry/components/registry-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "รายงานผู้ป่วยจิตเวช" };

export default async function PsychiatryReportsPage({
  searchParams,
}: PageProps<"/psychiatry/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={psychiatryQueryConfig}
      reportPath={psychiatryReportCopy.reportPath}
      heading={psychiatryReportCopy.heading}
      rpstChartTitle={psychiatryReportCopy.rpstChartTitle}
      rpstDescription={psychiatryReportCopy.rpstDescription}
      cohortDescription={psychiatryReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
