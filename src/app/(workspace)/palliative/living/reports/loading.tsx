import { livingReportCopy } from "@/features/living/config";
import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={livingReportCopy.heading}
      loadingLabel={livingReportCopy.loadingLabel}
    />
  );
}
