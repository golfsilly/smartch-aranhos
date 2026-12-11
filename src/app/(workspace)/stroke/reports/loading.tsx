import { RegistryReportsSkeleton } from "@/features/registry/components/registry-reports";
import { strokeReportCopy } from "@/features/stroke/config";

export default function Loading() {
  return (
    <RegistryReportsSkeleton
      heading={strokeReportCopy.heading}
      loadingLabel={strokeReportCopy.loadingLabel}
    />
  );
}
