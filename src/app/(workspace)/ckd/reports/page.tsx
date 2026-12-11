import { ckdQueryConfig, ckdReportCopy } from "@/features/ckd/config";
import { RegistryReports } from "@/features/registry/components/registry-reports";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "รายงานผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย",
};

export default async function CkdReportsPage({
  searchParams,
}: PageProps<"/ckd/reports">) {
  await requireSession();
  return (
    <RegistryReports
      config={ckdQueryConfig}
      reportPath={ckdReportCopy.reportPath}
      heading={ckdReportCopy.heading}
      rpstChartTitle={ckdReportCopy.rpstChartTitle}
      rpstDescription={ckdReportCopy.rpstDescription}
      cohortDescription={ckdReportCopy.cohortDescription}
      filters={await searchParams}
    />
  );
}
