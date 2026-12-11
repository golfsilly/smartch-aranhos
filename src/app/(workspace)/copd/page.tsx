import { CopdSearch } from "@/features/copd/components/copd-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ผู้ป่วยโรคหลอดลมอุดกั้นเรื้อรัง",
};

export default async function CopdPage() {
  await requireSession();

  return <CopdSearch />;
}
