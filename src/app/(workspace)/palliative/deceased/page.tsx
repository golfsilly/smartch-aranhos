import { DeceasedSearch } from "@/features/deceased/components/deceased-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ผู้ป่วยที่เสียชีวิต" };

export default async function PalliativeDeceasedPage() {
  await requireSession();

  return <DeceasedSearch />;
}
