"use server";

import { getAuthPrisma } from "@/lib/auth/prisma";
import { requireSession } from "@/lib/auth/session";
import { normalizeAvatar } from "./normalize-avatar";
import { parsePersonalDetails, personalDetailsSelect, serializePersonalDetails } from "./personal-details";
import { profileNameMaxLength, profileImageSource, type ProfilePersonalDetails } from "./profile-data";

export type ProfileSaveResult =
  | { status: "error"; message: string }
  | { status: "success"; name: string; image: string | null; personal: ProfilePersonalDetails };

export async function saveProfile(form: FormData): Promise<ProfileSaveResult> {
  const { user } = await requireSession();
  const name = form.get("name");
  const photoChange = form.get("photoChange");
  if (typeof name !== "string" || !name.trim() || name.trim().length > profileNameMaxLength) {
    return { status: "error", message: "กรุณากรอกชื่อที่แสดง ความยาวไม่เกิน 191 ตัวอักษร" };
  }
  if (photoChange !== "keep" && photoChange !== "replace" && photoChange !== "remove") {
    return { status: "error", message: "การเปลี่ยนรูปไม่ถูกต้อง กรุณาเลือกอีกครั้ง" };
  }
  const personal = parsePersonalDetails(form);
  if (personal.error) return { status: "error", message: personal.error };

  let image: string | null | undefined = photoChange === "remove" ? null : undefined;
  if (photoChange === "replace") {
    try {
      const photo = form.get("avatar");
      if (!(photo instanceof File)) throw new Error("Avatar is required.");
      image = await normalizeAvatar(photo);
    } catch {
      return { status: "error", message: "บันทึกรูปนี้ไม่ได้ กรุณาเลือกและครอบรูปใหม่" };
    }
  }

  try {
    const saved = await getAuthPrisma().user.update({
      where: { id: user.id },
      data: {
        name: name.trim(),
        ...(image !== undefined ? { image } : {}),
        ...(personal.data ? { profile: { upsert: { create: personal.data, update: personal.data } } } : {}),
      },
      select: { name: true, image: true, profile: { select: personalDetailsSelect } },
    });
    return { status: "success", name: saved.name, image: profileImageSource(saved.image), personal: serializePersonalDetails(saved.profile) };
  } catch {
    return { status: "error", message: "บันทึกโปรไฟล์ไม่สำเร็จ กรุณาลองอีกครั้ง" };
  }
}
