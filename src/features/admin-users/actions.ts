"use server";

import { parsePersonalDetails } from "@/features/profile/personal-details";
import { profileNameMaxLength } from "@/features/profile/profile-data";
import { getAuthPrisma } from "@/lib/auth/prisma";
import { getAdminSession } from "@/lib/auth/session";
import { hashPassword } from "better-auth/crypto";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { UserRole } from "../../../prisma/generated/enums";
import type { AdminActionResult } from "./types";

const validRoles = new Set<string>(Object.values(UserRole));
const usernamePattern = /^[a-zA-Z0-9_.]{3,30}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidRole(value: string): value is UserRole {
  return validRoles.has(value);
}

function getPrismaErrorCode(error: unknown): string | null {
  if (error && typeof error === "object" && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : null;
  }
  return null;
}

export async function createAdminUser(
  form: FormData,
): Promise<AdminActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการทำรายการนี้" };
  }

  const name = String(form.get("name") ?? "").trim();
  const usernameRaw = String(form.get("username") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const role = String(form.get("role") ?? "user");
  const password = String(form.get("password") ?? "");

  if (!name || name.length > profileNameMaxLength) {
    return { ok: false, error: "กรุณากรอกชื่อ-นามสกุล (ไม่เกิน 191 ตัวอักษร)" };
  }
  if (!usernamePattern.test(usernameRaw)) {
    return {
      ok: false,
      error: "ชื่อผู้ใช้ต้องยาว 3–30 ตัวอักษร ใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข . หรือ _",
    };
  }
  if (!emailPattern.test(email)) {
    return { ok: false, error: "กรุณากรอกรูปแบบอีเมลให้ถูกต้อง" };
  }
  if (!isValidRole(role)) {
    return { ok: false, error: "บทบาทผู้ใช้งานไม่ถูกต้อง" };
  }
  if (password.length !== 6) {
    return { ok: false, error: "รหัสผ่านต้องมีจำนวน 6 ตัวอักษรตามนโยบายระบบ" };
  }

  const personal = parsePersonalDetails(form);
  if ("error" in personal && personal.error) {
    return { ok: false, error: personal.error };
  }
  const personalData = "data" in personal ? personal.data : undefined;

  try {
    const prisma = getAuthPrisma();
    const userId = randomUUID();
    const hashedPassword = await hashPassword(password);

    const hasProfileData =
      personalData &&
      Object.values(personalData).some((v) => v !== null && v !== undefined);

    await prisma.user.create({
      data: {
        id: userId,
        name,
        username: usernameRaw.toLowerCase(),
        email,
        emailVerified: true,
        role,
        accounts: {
          create: {
            id: randomUUID(),
            accountId: userId,
            providerId: "credential",
            password: hashedPassword,
          },
        },
        ...(hasProfileData && personalData
          ? {
              profile: {
                create: {
                  position: personalData.position ?? null,
                  positionLevel: personalData.positionLevel ?? null,
                  nationalId: personalData.nationalId ?? null,
                  phone: personalData.phone ?? null,
                  birthDate: personalData.birthDate ?? null,
                },
              },
            }
          : {}),
      },
    });

    revalidatePath("/admin/users");
    return { ok: true, message: `สร้างบัญชีผู้ใช้งาน ${name} เรียบร้อยแล้ว` };
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return {
        ok: false,
        error: "ชื่อผู้ใช้หรืออีเมลนี้มีอยู่ในระบบแล้ว กรุณาตรวจสอบอีกครั้ง",
      };
    }
    return { ok: false, error: "ไม่สามารถสร้างผู้ใช้งานได้ กรุณาลองใหม่อีกครั้ง" };
  }
}

export async function updateAdminUser(
  form: FormData,
): Promise<AdminActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการทำรายการนี้" };
  }

  const userId = String(form.get("userId") ?? "").trim();
  const name = String(form.get("name") ?? "").trim();
  const usernameRaw = String(form.get("username") ?? "").trim();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const role = String(form.get("role") ?? "");

  if (!userId) {
    return { ok: false, error: "ไม่พบรหัสผู้ใช้งานที่ต้องการแก้ไข" };
  }
  if (!name || name.length > profileNameMaxLength) {
    return { ok: false, error: "กรุณากรอกชื่อ-นามสกุล (ไม่เกิน 191 ตัวอักษร)" };
  }
  if (usernameRaw && !usernamePattern.test(usernameRaw)) {
    return {
      ok: false,
      error: "ชื่อผู้ใช้ต้องยาว 3–30 ตัวอักษร ใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข . หรือ _",
    };
  }
  if (!emailPattern.test(email)) {
    return { ok: false, error: "กรุณากรอกรูปแบบอีเมลให้ถูกต้อง" };
  }
  if (!isValidRole(role)) {
    return { ok: false, error: "บทบาทผู้ใช้งานไม่ถูกต้อง" };
  }

  const personal = parsePersonalDetails(form);
  if ("error" in personal && personal.error) {
    return { ok: false, error: personal.error };
  }
  const personalData = "data" in personal ? personal.data : undefined;

  try {
    const prisma = getAuthPrisma();
    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!existing) {
      return { ok: false, error: "ไม่พบผู้ใช้งานในระบบ" };
    }

    if (existing.role === UserRole.admin && role !== UserRole.admin) {
      if (existing.id === session.user.id) {
        return {
          ok: false,
          error: "ไม่สามารถลดสิทธิ์ผู้ดูแลระบบของบัญชีตนเองได้",
        };
      }
      const adminCount = await prisma.user.count({
        where: { role: UserRole.admin },
      });
      if (adminCount <= 1) {
        return {
          ok: false,
          error: "ต้องมีผู้ดูแลระบบอย่างน้อย 1 บัญชีในระบบ",
        };
      }
    }

    await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        email,
        username: usernameRaw ? usernameRaw.toLowerCase() : null,
        role,
        ...(personalData
          ? {
              profile: {
                upsert: {
                  create: {
                    position: personalData.position ?? null,
                    positionLevel: personalData.positionLevel ?? null,
                    nationalId: personalData.nationalId ?? null,
                    phone: personalData.phone ?? null,
                    birthDate: personalData.birthDate ?? null,
                  },
                  update: {
                    position: personalData.position ?? null,
                    positionLevel: personalData.positionLevel ?? null,
                    nationalId: personalData.nationalId ?? null,
                    phone: personalData.phone ?? null,
                    birthDate: personalData.birthDate ?? null,
                  },
                },
              },
            }
          : {}),
      },
    });

    revalidatePath("/admin/users");
    return { ok: true, message: `บันทึกข้อมูลของ ${name} เรียบร้อยแล้ว` };
  } catch (error) {
    if (getPrismaErrorCode(error) === "P2002") {
      return {
        ok: false,
        error: "ชื่อผู้ใช้หรืออีเมลนี้ซ้ำกับบัญชีอื่นในระบบ",
      };
    }
    return { ok: false, error: "ไม่สามารถบันทึกข้อมูลผู้ใช้งานได้ กรุณาลองใหม่" };
  }
}

export async function resetAdminUserPassword(
  form: FormData,
): Promise<AdminActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการทำรายการนี้" };
  }

  const userId = String(form.get("userId") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const revokeSessions = form.get("revokeSessions") !== "false";

  if (!userId) {
    return { ok: false, error: "ไม่พบรหัสผู้ใช้งาน" };
  }
  if (password.length !== 6) {
    return { ok: false, error: "รหัสผ่านใหม่ต้องมี 6 ตัวอักษรตามนโยบายระบบ" };
  }

  try {
    const prisma = getAuthPrisma();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true },
    });
    if (!user) {
      return { ok: false, error: "ไม่พบผู้ใช้งานในระบบ" };
    }

    const hashedPassword = await hashPassword(password);
    const credentialAccount = await prisma.account.findFirst({
      where: { userId, providerId: "credential" },
      select: { id: true },
    });

    await prisma.$transaction(async (tx) => {
      if (credentialAccount) {
        await tx.account.update({
          where: { id: credentialAccount.id },
          data: { password: hashedPassword },
        });
      } else {
        await tx.account.create({
          data: {
            id: randomUUID(),
            accountId: userId,
            providerId: "credential",
            userId,
            password: hashedPassword,
          },
        });
      }

      if (revokeSessions && userId !== session.user.id) {
        await tx.session.deleteMany({ where: { userId } });
      }
    });

    revalidatePath("/admin/users");
    return {
      ok: true,
      message: `ตั้งรหัสผ่านใหม่ให้ ${user.name} เรียบร้อยแล้ว${
        revokeSessions && userId !== session.user.id
          ? " และยกเลิกเซสชันเดิมทั้งหมด"
          : ""
      }`,
    };
  } catch {
    return { ok: false, error: "ไม่สามารถตั้งรหัสผ่านใหม่ได้ กรุณาลองอีกครั้ง" };
  }
}

export async function revokeAdminUserSessions(
  userId: string,
  sessionId?: string,
): Promise<AdminActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการทำรายการนี้" };
  }

  if (!userId) {
    return { ok: false, error: "ไม่พบรหัสผู้ใช้งาน" };
  }

  try {
    const prisma = getAuthPrisma();
    if (sessionId) {
      await prisma.session.deleteMany({
        where: { id: sessionId, userId },
      });
    } else {
      await prisma.session.deleteMany({
        where: {
          userId,
          ...(userId === session.user.id ? { id: { not: session.session.id } } : {}),
        },
      });
    }

    revalidatePath("/admin/users");
    return {
      ok: true,
      message: sessionId
        ? "ยกเลิกเซสชันที่เลือกเรียบร้อยแล้ว"
        : "บังคับออกจากระบบทุกเซสชันเรียบร้อยแล้ว",
    };
  } catch {
    return { ok: false, error: "ไม่สามารถยกเลิกเซสชันได้ กรุณาลองอีกครั้ง" };
  }
}

export async function unlinkAdminUserProvider(
  userId: string,
  accountRowId: string,
): Promise<AdminActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการทำรายการนี้" };
  }

  try {
    const prisma = getAuthPrisma();
    const accounts = await prisma.account.findMany({
      where: { userId },
      select: { id: true, providerId: true },
    });

    const target = accounts.find((a) => a.id === accountRowId);
    if (!target) {
      return { ok: false, error: "ไม่พบการเชื่อมโยงบัญชีที่ต้องการยกเลิก" };
    }
    if (accounts.length <= 1) {
      return {
        ok: false,
        error: "ไม่สามารถยกเลิกช่องทางเข้าสู่ระบบสุดท้ายของผู้ใช้งานได้",
      };
    }

    await prisma.account.delete({ where: { id: target.id } });
    revalidatePath("/admin/users");
    return { ok: true, message: "ยกเลิกการเชื่อมโยงช่องทางเข้าสู่ระบบเรียบร้อยแล้ว" };
  } catch {
    return { ok: false, error: "ไม่สามารถยกเลิกการเชื่อมโยงได้ กรุณาลองอีกครั้ง" };
  }
}

export async function deleteAdminUser(
  userId: string,
): Promise<AdminActionResult> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, error: "คุณไม่มีสิทธิ์ผู้ดูแลระบบในการทำรายการนี้" };
  }

  if (!userId) {
    return { ok: false, error: "ไม่พบรหัสผู้ใช้งาน" };
  }
  if (userId === session.user.id) {
    return { ok: false, error: "ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้" };
  }

  try {
    const prisma = getAuthPrisma();
    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, role: true },
    });
    if (!target) {
      return { ok: false, error: "ไม่พบผู้ใช้งานในระบบ" };
    }

    if (target.role === UserRole.admin) {
      const adminCount = await prisma.user.count({
        where: { role: UserRole.admin },
      });
      if (adminCount <= 1) {
        return {
          ok: false,
          error: "ไม่สามารถลบผู้ดูแลระบบคนสุดท้ายได้",
        };
      }
    }

    await prisma.user.delete({ where: { id: userId } });
    revalidatePath("/admin/users");
    return { ok: true, message: `ลบบัญชี ${target.name} ออกจากระบบแล้ว` };
  } catch {
    return { ok: false, error: "ไม่สามารถลบผู้ใช้งานได้ กรุณาลองอีกครั้ง" };
  }
}
