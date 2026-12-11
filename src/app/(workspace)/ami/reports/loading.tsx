import { amiReportCopy } from "@/features/ami/config";
import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={amiReportCopy.heading}
      loadingLabel={amiReportCopy.loadingLabel}
    />
  );
}
