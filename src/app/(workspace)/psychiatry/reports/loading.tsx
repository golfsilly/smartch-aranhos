import { psychiatryReportCopy } from "@/features/psychiatry/config";
import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={psychiatryReportCopy.heading}
      loadingLabel={psychiatryReportCopy.loadingLabel}
    />
  );
}
