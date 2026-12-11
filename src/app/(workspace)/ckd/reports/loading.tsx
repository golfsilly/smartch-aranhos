import { ckdReportCopy } from "@/features/ckd/config";
import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={ckdReportCopy.heading}
      loadingLabel={ckdReportCopy.loadingLabel}
    />
  );
}
