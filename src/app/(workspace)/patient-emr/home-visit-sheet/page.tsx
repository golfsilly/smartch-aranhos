import { HomeVisitSheetClient } from "@/features/patient-emr/components/home-visit-sheet-client";
import { HomeVisitSheetSkeleton } from "@/features/patient-emr/components/home-visit-sheet-skeleton";
import { getHomeVisitSheetData } from "@/features/patient-emr/home-visit-sheet-queries";
import { logDataAccess } from "@/lib/audit/access-log";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "ใบสรุปข้อมูลส่งต่อเยี่ยมบ้าน (Home Visit Referral Sheet)",
};

async function HomeVisitSheetLoader({
  searchParams,
}: {
  searchParams: Promise<{ hn?: string | string[] }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const rawHn = Array.isArray(params.hn) ? params.hn[0] : params.hn;
  const hn = typeof rawHn === "string" ? rawHn.trim() : "";

  const data = hn ? await getHomeVisitSheetData(hn) : null;

  if (data) {
    void logDataAccess({
      action: "home_visit_view",
      resource: "home-visit-sheet",
      targetHn: data.emr.patient.hn,
      targetLabel: data.emr.patient.name,
      detail: `เปิดดูตัวอย่างใบส่งต่อเยี่ยมบ้าน${data.healthCenter ? ` (${data.healthCenter})` : ""}`,
      actor: {
        id: session.user.id,
        name: session.user.name || session.user.email,
        role: session.user.role,
      },
    });
  }

  return (
    <HomeVisitSheetClient
      key={hn || "empty"}
      data={data}
      initialHn={hn}
      staffName={session.user.name || session.user.email}
    />
  );
}

export default function HomeVisitSheetPage({
  searchParams,
}: PageProps<"/patient-emr/home-visit-sheet">) {
  return (
    <Suspense fallback={<HomeVisitSheetSkeleton />}>
      <HomeVisitSheetLoader searchParams={searchParams} />
    </Suspense>
  );
}
