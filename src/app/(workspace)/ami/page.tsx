import { AmiSearch } from "@/features/ami/components/ami-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ผู้ป่วยหัวใจขาดเลือดเฉียบพลัน" };

export default async function AmiPage() {
  await requireSession();

  return <AmiSearch />;
}
