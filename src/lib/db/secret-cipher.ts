import "server-only";

import { env } from "@/env";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const CIPHER_PREFIX = "v1:";
const IV_LENGTH = 12;

function getEncryptionKey(): Buffer {
  const rawSecret = env.DB_CONFIG_ENCRYPTION_KEY ?? env.BETTER_AUTH_SECRET;

  return createHash("sha256")
    .update(`smartch-db-config-key:${rawSecret}`)
    .digest();
}

export function encryptDbSecret(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return `${CIPHER_PREFIX}${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptDbSecret(payload: string | null | undefined): string | null {
  if (!payload) return null;
  if (!payload.startsWith(CIPHER_PREFIX)) return null;

  try {
    const parts = payload.slice(CIPHER_PREFIX.length).split(":");
    if (parts.length !== 3) return null;
    const [ivB64, tagB64, dataB64] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivB64, "base64");
    const authTag = Buffer.from(tagB64, "base64");
    const encrypted = Buffer.from(dataB64, "base64");

    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}
