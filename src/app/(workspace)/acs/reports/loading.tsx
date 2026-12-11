import { acsReportCopy } from "@/features/acs/config";
import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={acsReportCopy.heading}
      loadingLabel={acsReportCopy.loadingLabel}
    />
  );
}
