import { AcsSearch } from "@/features/acs/components/acs-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ผู้ป่วยภาวะกล้ามเนื้อหัวใจขาดเลือดเฉียบพลัน",
};

export default async function AcsPage() {
  await requireSession();

  return <AcsSearch />;
}
