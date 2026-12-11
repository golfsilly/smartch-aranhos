import { EclaimGapSkeleton } from "@/features/eclaim-gap/components/eclaim-gap-skeleton";
import { EclaimGapView } from "@/features/eclaim-gap/components/eclaim-gap-view";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "วิเคราะห์เคสตกหล่นส่งเบิก E-Claim (Gap Analysis)",
};

export default function PalliativeEclaimGapPage() {
  return (
    <Suspense fallback={<EclaimGapSkeleton />}>
      <EclaimGapView />
    </Suspense>
  );
}
