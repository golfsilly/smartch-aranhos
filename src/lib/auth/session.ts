import "server-only";
import { getSessionCookie } from "better-auth/cookies";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { UserRole } from "../../../prisma/generated/enums";
import { getAuth } from "./server";

export const getOptionalSession = cache(async function getOptionalSession() {
  const requestHeaders = await headers();
  if (!getSessionCookie(requestHeaders)) return null;

  return getAuth().api.getSession({ headers: requestHeaders });
});

export async function requireSession() {
  const session = await getOptionalSession();
  if (!session) redirect("/login");
  return session;
}

export async function getAdminSession() {
  const session = await getOptionalSession();
  if (!session || session.user.role !== UserRole.admin) return null;
  return session;
}

export async function requireAdminSession() {
  const session = await requireSession();
  if (session.user.role !== UserRole.admin) redirect("/workspace");
  return session;
}
