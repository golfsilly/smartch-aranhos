import { EclaimView } from "@/features/palliative-eclaim/components/eclaim-view";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ทะเบียนส่งเบิก E-Claim ที่ได้รับเงินแล้ว",
};

export default async function PalliativeEclaimPage() {
  await requireSession();

  return <EclaimView />;
}
