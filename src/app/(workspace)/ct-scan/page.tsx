import { CtScanView } from "@/features/ct-scan/components/ct-scan-view";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "รายงาน CT Scan" };

export default async function CtScanPage() {
  await requireSession();

  return <CtScanView />;
}
