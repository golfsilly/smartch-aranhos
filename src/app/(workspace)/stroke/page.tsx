import { StrokeSearch } from "@/features/stroke/components/stroke-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ผู้ป่วยโรคหลอดเลือดสมอง" };

export default async function StrokePage() {
  await requireSession();

  return <StrokeSearch />;
}
