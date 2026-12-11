import { ProfileForm } from "@/features/profile/profile-form";
import { profileImageSource } from "@/features/profile/profile-data";
import { personalDetailsSelect, serializePersonalDetails } from "@/features/profile/personal-details";
import { getAuthPrisma } from "@/lib/auth/prisma";
import { requireSession } from "@/lib/auth/session";
import { getBangkokDate } from "@/lib/dates";
import { UserRound } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";

export const metadata: Metadata = { title: "โปรไฟล์ของฉัน" };

export default async function ProfilePage() {
  const { user } = await requireSession();
  const record = await getAuthPrisma().userProfile.findUnique({
    where: { userId: user.id },
    select: personalDetailsSelect,
  });
  await io();

  return (
    <section className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-6">
      <header className="flex items-center gap-4 rounded-2xl border border-primary/15 bg-linear-to-br from-muted via-card to-card px-4 py-5 sm:px-6 sm:py-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-linear-to-br from-primary/20 to-muted text-primary sm:size-13">
          <UserRound aria-hidden="true" className="size-5 sm:size-6" />
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight sm:text-3xl">โปรไฟล์ของฉัน</h1>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">จัดการข้อมูลส่วนตัวและรูปโปรไฟล์ของคุณ</p>
        </div>
      </header>
      <ProfileForm today={getBangkokDate()} profile={{
        name: user.name,
        email: user.email,
        username: user.username ?? null,
        role: user.role,
        image: profileImageSource(user.image),
        personal: serializePersonalDetails(record),
      }} />
    </section>
  );
}
