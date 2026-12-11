import "server-only";

import sharp from "sharp";
import { avatarDataPrefix, avatarMaxStoredBytes, avatarSize } from "./profile-data";

const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export async function normalizeAvatar(file: File) {
  if (file.size === 0 || file.size > 350 * 1024) throw new Error("Invalid avatar size.");

  const bytes = Buffer.from(await file.arrayBuffer());
  const isWebp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  const isPng = bytes.subarray(0, pngSignature.length).equals(pngSignature);
  if (!isWebp && !isPng) throw new Error("Invalid avatar format.");

  const image = sharp(bytes, { limitInputPixels: avatarSize * avatarSize, failOn: "error" });
  const { format, width, height, pages } = await image.metadata();
  if ((format !== "webp" && format !== "png") || width !== avatarSize || height !== avatarSize || (pages ?? 1) !== 1) {
    throw new Error("Invalid avatar dimensions.");
  }

  let avatar = await image.clone().webp({ quality: 76, alphaQuality: 65 }).toBuffer();
  if (avatar.length > avatarMaxStoredBytes) {
    avatar = await image.resize(160, 160).webp({ quality: 55, alphaQuality: 55 }).toBuffer();
  }
  if (avatar.length > avatarMaxStoredBytes) throw new Error("Compressed avatar is too large.");

  return avatarDataPrefix + avatar.toString("base64");
}
