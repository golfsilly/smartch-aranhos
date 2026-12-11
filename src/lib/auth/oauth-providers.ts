import "server-only";

import { env } from "@/env";
import type { GenericOAuthConfig, GenericOAuthUserInfo } from "better-auth/plugins";
import { getAuthPrisma } from "./prisma";

type OAuth2Tokens = Awaited<
  ReturnType<NonNullable<GenericOAuthConfig["getToken"]>>
>;

export type OAuthProviderKey = "providerid";

export type OAuthAvailability = Record<OAuthProviderKey, boolean>;

export type OAuthProfileSyncPayload = {
  position?: string | null;
  positionLevel?: string | null;
  nationalId?: string | null;
  phone?: string | null;
  birthDate?: Date | null;
  expiresAt: number;
};

const pendingProfileSync = new Map<string, OAuthProfileSyncPayload>();

function queueProfileSync(email: string, data: Omit<OAuthProfileSyncPayload, "expiresAt">) {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return;

  const now = Date.now();
  for (const [key, entry] of pendingProfileSync) {
    if (entry.expiresAt <= now) pendingProfileSync.delete(key);
  }

  pendingProfileSync.set(normalized, {
    ...data,
    expiresAt: now + 2 * 60 * 1000,
  });
}

export async function applyPendingOAuthProfileSync(userId: string, email: string) {
  const normalized = email.trim().toLowerCase();
  const entry = pendingProfileSync.get(normalized);
  if (!entry) return;
  pendingProfileSync.delete(normalized);
  if (entry.expiresAt <= Date.now()) return;

  try {
    const prisma = getAuthPrisma();
    const existing = await prisma.userProfile.findUnique({ where: { userId } });

    const nextPosition = existing?.position || entry.position || null;
    const nextPositionLevel = existing?.positionLevel || entry.positionLevel || null;
    const nextNationalId = existing?.nationalId || entry.nationalId || null;
    const nextPhone = existing?.phone || entry.phone || null;
    const nextBirthDate = existing?.birthDate || entry.birthDate || null;

    if (
      !nextPosition &&
      !nextPositionLevel &&
      !nextNationalId &&
      !nextPhone &&
      !nextBirthDate
    ) {
      return;
    }

    await prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        position: nextPosition,
        positionLevel: nextPositionLevel,
        nationalId: nextNationalId,
        phone: nextPhone,
        birthDate: nextBirthDate,
      },
      update: {
        position: nextPosition,
        positionLevel: nextPositionLevel,
        nationalId: nextNationalId,
        phone: nextPhone,
        birthDate: nextBirthDate,
      },
    });
  } catch (error) {
    console.error("[OAuth] Could not sync user profile details", error);
  }
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeNationalId(value: unknown): string | null {
  const text = asNonEmptyString(value);
  if (!text) return null;
  const digits = text.replace(/\D/g, "");
  return /^\d{13}$/.test(digits) ? digits : null;
}

function normalizePhone(value: unknown): string | null {
  const text = asNonEmptyString(value);
  if (!text) return null;
  const cleaned = text.replace(/[^\d+]/g, "").slice(0, 16);
  return cleaned.length >= 9 ? cleaned : null;
}

function parseIsoBirthDate(value: unknown): Date | null {
  const text = asNonEmptyString(value);
  if (!text) return null;
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  let year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  // Handle Buddhist Era dates if returned by Thai government IdPs
  if (year > 2400) year -= 543;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  return Number.isFinite(date.valueOf()) ? date : null;
}

function isEmailAddress(value: string | null): value is string {
  return Boolean(value && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
}

function formatThaiFullName(parts: {
  title?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fallbackName?: string | null;
}): string {
  const title = parts.title?.trim() ?? "";
  const first = parts.firstName?.trim() ?? "";
  const last = parts.lastName?.trim() ?? "";

  if (first || last) {
    const joinedFirst = title ? `${title}${first}` : first;
    return [joinedFirst, last].filter(Boolean).join(" ").trim();
  }
  return parts.fallbackName?.trim() || "ผู้ใช้งานระบบ";
}

function readRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function allowOAuthAutoSignUp(): boolean {
  return env.AUTH_OAUTH_ALLOW_AUTO_SIGNUP !== "false";
}

function getProviderIdEnv() {
  const healthClientId = env.HEALTH_ID_CLIENT_ID;
  const healthClientSecret = env.HEALTH_ID_CLIENT_SECRET;
  const providerClientId = env.PROVIDER_ID_CLIENT_ID;
  const providerSecretKey = env.PROVIDER_ID_SECRET_KEY;

  if (!healthClientId || !healthClientSecret || !providerClientId || !providerSecretKey) {
    return null;
  }

  const baseURL = env.BETTER_AUTH_URL.replace(/\/+$/, "");
  return {
    healthClientId,
    healthClientSecret,
    providerClientId,
    providerSecretKey,
    authorizeUrl: env.HEALTH_ID_AUTHORIZE_URL ?? "https://moph.id.th/oauth/redirect",
    healthTokenUrl: env.HEALTH_ID_TOKEN_URL ?? "https://moph.id.th/api/v1/token",
    providerTokenUrl:
      env.PROVIDER_ID_TOKEN_URL ?? "https://provider.id.th/api/v1/services/token",
    providerProfileUrl:
      env.PROVIDER_ID_PROFILE_URL ?? "https://provider.id.th/api/v1/services/profile",
    redirectURI:
      env.PROVIDER_ID_REDIRECT_URI ?? `${baseURL}/api/auth/callback/providerid`,
  };
}

export function getOAuthAvailability(): OAuthAvailability {
  return {
    providerid: Boolean(getProviderIdEnv()),
  };
}

async function resolveExistingEmail(params: {
  providerId: OAuthProviderKey;
  accountId: string;
  nationalId: string | null;
  email: string | null;
}): Promise<{ email: string | null; userId: string | null }> {
  const prisma = getAuthPrisma();

  const linkedAccount = await prisma.account.findFirst({
    where: { providerId: params.providerId, accountId: params.accountId },
    select: { userId: true, user: { select: { email: true } } },
  });
  if (linkedAccount?.user?.email) {
    return { email: linkedAccount.user.email, userId: linkedAccount.userId };
  }

  if (params.nationalId) {
    const matchedProfile = await prisma.userProfile.findFirst({
      where: { nationalId: params.nationalId },
      select: { userId: true, user: { select: { email: true } } },
    });
    if (matchedProfile?.user?.email) {
      return { email: matchedProfile.user.email, userId: matchedProfile.userId };
    }
  }

  if (params.email) {
    const matchedUser = await prisma.user.findUnique({
      where: { email: params.email.toLowerCase() },
      select: { id: true, email: true },
    });
    if (matchedUser) {
      return { email: matchedUser.email, userId: matchedUser.id };
    }
  }

  return { email: null, userId: null };
}

function buildProviderIdConfig(): GenericOAuthConfig<OAuthProviderKey> | null {
  const env = getProviderIdEnv();
  if (!env) return null;

  return {
    providerId: "providerid",
    name: "Provider ID (MOPH)",
    authorizationUrl: env.authorizeUrl,
    tokenUrl: env.providerTokenUrl,
    clientId: env.healthClientId,
    clientSecret: env.healthClientSecret,
    redirectURI: env.redirectURI,
    responseType: "code",
    pkce: false,
    disableSignUp: !allowOAuthAutoSignUp(),
    accountSubject: ({ profile }) => String(profile.id ?? ""),
    async getToken({ code, redirectURI }): Promise<OAuth2Tokens> {
      const effectiveRedirect = env.redirectURI ?? redirectURI;

      // Step 1: Exchange authorization code with Health ID
      const healthResponse = await fetch(env.healthTokenUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          grant_type: "authorization_code",
          code,
          redirect_uri: effectiveRedirect,
          client_id: env.healthClientId,
          client_secret: env.healthClientSecret,
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (!healthResponse.ok) {
        throw new Error(`Health ID token exchange failed (${healthResponse.status}).`);
      }

      const healthJson = readRecord(await healthResponse.json());
      const healthData = readRecord(healthJson.data ?? healthJson);
      const healthAccessToken = asNonEmptyString(healthData.access_token);
      if (!healthAccessToken) {
        throw new Error("Health ID did not return an access_token.");
      }

      // Step 2: Exchange Health ID token for MOPH Provider ID token
      const providerResponse = await fetch(env.providerTokenUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          client_id: env.providerClientId,
          secret_key: env.providerSecretKey,
          token_by: "Health ID",
          token: healthAccessToken,
        }),
        signal: AbortSignal.timeout(15_000),
      });

      if (!providerResponse.ok) {
        throw new Error(`Provider ID token exchange failed (${providerResponse.status}).`);
      }

      const providerJson = readRecord(await providerResponse.json());
      const providerData = readRecord(providerJson.data ?? providerJson);
      const providerAccessToken = asNonEmptyString(providerData.access_token);
      if (!providerAccessToken) {
        throw new Error("Provider ID did not return an access_token.");
      }

      const expiresIn = Number(providerData.expires_in);
      const accessTokenExpiresAt =
        Number.isFinite(expiresIn) && expiresIn > 0
          ? new Date(Date.now() + expiresIn * 1000)
          : undefined;

      return {
        tokenType: "Bearer",
        accessToken: providerAccessToken,
        refreshToken: asNonEmptyString(providerData.refresh_token) ?? undefined,
        accessTokenExpiresAt,
        raw: {
          health: healthData,
          provider: providerData,
        },
      };
    },
    async getUserInfo(tokens): Promise<GenericOAuthUserInfo | null> {
      if (!tokens.accessToken) return null;

      const profileUrl = new URL(env.providerProfileUrl);
      if (!profileUrl.searchParams.has("moph_center_token")) {
        profileUrl.searchParams.set("moph_center_token", "1");
      }

      const response = await fetch(profileUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "client-id": env.providerClientId,
          "secret-key": env.providerSecretKey,
          Authorization: `Bearer ${tokens.accessToken}`,
        },
        signal: AbortSignal.timeout(15_000),
      });

      if (!response.ok) return null;

      const json = readRecord(await response.json());
      const profile = readRecord(json.data ?? json);

      const providerAccountId =
        asNonEmptyString(profile.provider_id) ??
        asNonEmptyString(profile.account_id) ??
        asNonEmptyString(profile.hash_cid);
      if (!providerAccountId) return null;

      const nationalId = normalizeNationalId(profile.cid ?? profile.pid);
      const phone = normalizePhone(profile.mobile_number ?? profile.phone);
      const birthDate = parseIsoBirthDate(profile.date_of_birth ?? profile.birthdate);

      const organizations = Array.isArray(profile.organization)
        ? profile.organization.map(readRecord)
        : [];
      const primaryOrg = organizations[0] ?? {};
      const position = asNonEmptyString(primaryOrg.position)?.slice(0, 100) ?? null;
      const positionLevel =
        asNonEmptyString(primaryOrg.position_type ?? primaryOrg.hname_th)?.slice(0, 100) ??
        null;

      const name = formatThaiFullName({
        title: asNonEmptyString(profile.title_th),
        firstName: asNonEmptyString(profile.name_th),
        fallbackName:
          asNonEmptyString(profile.name_eng) ??
          asNonEmptyString(profile.fullname_th) ??
          `Provider ${providerAccountId.slice(-6)}`,
      });

      const rawEmail = asNonEmptyString(profile.email)?.toLowerCase() ?? null;
      const validProviderEmail = isEmailAddress(rawEmail) ? rawEmail : null;

      const existing = await resolveExistingEmail({
        providerId: "providerid",
        accountId: providerAccountId,
        nationalId,
        email: validProviderEmail,
      });

      const safeAccountKey = providerAccountId.replace(/[^a-zA-Z0-9._-]/g, "").toLowerCase();
      const resolvedEmail =
        existing.email ??
        validProviderEmail ??
        `provider.${safeAccountKey || "staff"}@provider.local`;

      queueProfileSync(resolvedEmail, {
        position,
        positionLevel,
        nationalId,
        phone,
        birthDate,
      });

      if (existing.userId) {
        await applyPendingOAuthProfileSync(existing.userId, resolvedEmail);
      }

      return {
        id: providerAccountId,
        email: resolvedEmail,
        emailVerified: true,
        name,
        image: undefined,
      };
    },
  };
}

export function getConfiguredGenericOAuthProviders(): GenericOAuthConfig<OAuthProviderKey>[] {
  const providers: GenericOAuthConfig<OAuthProviderKey>[] = [];
  const providerId = buildProviderIdConfig();
  if (providerId) providers.push(providerId);
  return providers;
}
