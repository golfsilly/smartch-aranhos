import { copdReportCopy } from "@/features/copd/config";
import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={copdReportCopy.heading}
      loadingLabel={copdReportCopy.loadingLabel}
    />
  );
}
