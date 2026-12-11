import "server-only";

import {
  personalDetailsSelect,
  serializePersonalDetails,
} from "@/features/profile/personal-details";
import { profileImageSource } from "@/features/profile/profile-data";
import { getOAuthAvailability } from "@/lib/auth/oauth-providers";
import { getAuthPrisma } from "@/lib/auth/prisma";
import { getBangkokDate } from "@/lib/dates";
import type { UserRole } from "../../../prisma/generated/enums";
import type {
  AdminUserRecord,
  AdminUsersDashboardData,
  AdminUserStats,
} from "./types";

export async function getAdminUsersData(
  currentAdminId: string,
): Promise<AdminUsersDashboardData> {
  const prisma = getAuthPrisma();
  const now = new Date();

  const rawUsers = await prisma.user.findMany({
    orderBy: [{ createdAt: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      role: true,
      image: true,
      emailVerified: true,
      createdAt: true,
      updatedAt: true,
      profile: {
        select: personalDetailsSelect,
      },
      accounts: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          providerId: true,
          accountId: true,
          createdAt: true,
        },
      },
      sessions: {
        where: { expiresAt: { gt: now } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          expiresAt: true,
          ipAddress: true,
          userAgent: true,
        },
      },
    },
  });

  const byRole: Record<UserRole, number> = {
    admin: 0,
    doctor: 0,
    nurse: 0,
    user: 0,
  };

  let credentialUsers = 0;
  let providerIdUsers = 0;
  let oauthLinkedUsers = 0;
  let activeSessionsTotal = 0;
  let onlineUsers = 0;

  const users: AdminUserRecord[] = rawUsers.map((user) => {
    byRole[user.role] += 1;

    const providerSet = new Set(user.accounts.map((a) => a.providerId));
    if (providerSet.has("credential")) credentialUsers += 1;
    if (providerSet.has("providerid")) {
      providerIdUsers += 1;
      oauthLinkedUsers += 1;
    }

    activeSessionsTotal += user.sessions.length;
    if (user.sessions.length > 0) onlineUsers += 1;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
      role: user.role,
      image: profileImageSource(user.image),
      emailVerified: user.emailVerified,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      personal: serializePersonalDetails(user.profile),
      accounts: user.accounts.map((account) => ({
        id: account.id,
        providerId: account.providerId,
        accountId: account.accountId,
        createdAt: account.createdAt.toISOString(),
      })),
      activeSessions: user.sessions.map((session) => ({
        id: session.id,
        createdAt: session.createdAt.toISOString(),
        expiresAt: session.expiresAt.toISOString(),
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
      })),
    };
  });

  const stats: AdminUserStats = {
    totalUsers: users.length,
    byRole,
    credentialUsers,
    providerIdUsers,
    oauthLinkedUsers,
    activeSessionsTotal,
    onlineUsers,
  };

  return {
    currentAdminId,
    users,
    stats,
    oauthAvailability: getOAuthAvailability(),
    today: getBangkokDate(),
  };
}
