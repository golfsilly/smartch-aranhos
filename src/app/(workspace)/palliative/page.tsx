import { PalliativeSearch } from "@/features/palliative/components/palliative-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ผู้ป่วยประคับประคอง" };

export default async function PalliativePage() {
  await requireSession();

  return <PalliativeSearch />;
}
