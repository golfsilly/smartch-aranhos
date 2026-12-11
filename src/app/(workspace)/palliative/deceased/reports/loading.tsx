import { deceasedReportCopy } from "@/features/deceased/config";
import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={deceasedReportCopy.heading}
      loadingLabel={deceasedReportCopy.loadingLabel}
    />
  );
}
