import { LivingSearch } from "@/features/living/components/living-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ผู้ป่วยที่ยังมีชีวิต" };

export default async function PalliativeLivingPage() {
  await requireSession();

  return <LivingSearch />;
}
