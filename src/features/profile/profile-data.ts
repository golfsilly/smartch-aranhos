import type { UserRole } from "../../../prisma/generated/enums";

export const roleLabels = {
  admin: "ผู้ดูแลระบบ",
  doctor: "แพทย์",
  nurse: "พยาบาล",
  user: "ผู้ใช้งาน",
} satisfies Record<UserRole, string>;

export const avatarSize = 256;
export const avatarMaxStoredBytes = 24 * 1024;
export const avatarDataPrefix = "data:image/webp;base64,";
export const profileNameMaxLength = 191;
export const profilePositionMaxLength = 100;
export const personalFieldNames = ["position", "positionLevel", "nationalId", "phone", "birthDate"] as const;

export type ProfilePersonalDetails = Record<(typeof personalFieldNames)[number], string>;

export type ProfileDetails = {
  name: string;
  email: string;
  username: string | null;
  role: UserRole;
  image: string | null;
  personal: ProfilePersonalDetails;
};

export function profileImageSource(value: string | null | undefined) {
  if (!value || value.length > avatarDataPrefix.length + Math.ceil(avatarMaxStoredBytes / 3) * 4) return null;
  return /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : null;
}
