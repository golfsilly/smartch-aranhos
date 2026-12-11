import { PsychiatrySearch } from "@/features/psychiatry/components/psychiatry-search";
import { requireSession } from "@/lib/auth/session";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ผู้ป่วยจิตเวช" };

export default async function PsychiatryPage() {
  await requireSession();

  return <PsychiatrySearch />;
}
