import { CkdSearch } from "@/features/ckd/components/ckd-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ผู้ป่วยโรคไตเรื้อรังระยะสุดท้าย",
};

export default async function CkdPage() {
  await requireSession();

  return <CkdSearch />;
}
