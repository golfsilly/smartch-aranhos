import "server-only";
import { env } from "@/env";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { genericOAuth, username } from "better-auth/plugins";
import nodemailer from "nodemailer";
import { UserRole } from "../../../prisma/generated/enums";
import {
  applyPendingOAuthProfileSync,
  getConfiguredGenericOAuthProviders,
} from "./oauth-providers";
import { getAuthPrisma } from "./prisma";

const sessionLifetime = 7 * 24 * 60 * 60;

function createAuth() {
  const secret = env.BETTER_AUTH_SECRET;
  const baseURL = env.BETTER_AUTH_URL;
  const oauthProviders = getConfiguredGenericOAuthProviders();

  return betterAuth({
    secret,
    baseURL,
    database: prismaAdapter(getAuthPrisma(), { provider: "mysql", transaction: true }),
    plugins: [
      username({ displayUsername: false }),
      ...(oauthProviders.length > 0 ? [genericOAuth({ config: oauthProviders })] : []),
    ],
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["providerid"],
        requireLocalEmailVerified: false,
      },
    },
    user: {
      additionalFields: {
        role: {
          type: Object.values(UserRole),
          defaultValue: UserRole.user,
          input: false,
        },
      },
    },
    disabledPaths: ["/sign-in/email", "/is-username-available"],
    session: { expiresIn: sessionLifetime, disableSessionRefresh: true },
    databaseHooks: {
      user: {
        create: {
          async after(user) {
            await applyPendingOAuthProfileSync(user.id, user.email);
          },
        },
      },
      session: {
        create: {
          async before(session) {
            return { data: { ...session, expiresAt: new Date(Date.now() + sessionLifetime * 1000) } };
          },
        },
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/username": { window: 300, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 6,
      maxPasswordLength: 6,
      resetPasswordTokenExpiresIn: 30 * 60,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, url }) {
        const from = env.SMTP_FROM ?? env.AUTH_MAIL_FROM;
        try {
          if (!from) throw new Error("Missing SMTP_FROM / AUTH_MAIL_FROM.");

          const transporter = env.SMTP_HOST
            ? nodemailer.createTransport({
                host: env.SMTP_HOST,
                port: env.SMTP_PORT ?? 587,
                secure: env.SMTP_SECURE === "true",
                auth:
                  env.SMTP_USER && env.SMTP_PASSWORD
                    ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
                    : undefined,
              })
            : env.AUTH_SMTP_URL
              ? nodemailer.createTransport(env.AUTH_SMTP_URL)
              : null;

          if (!transporter) throw new Error("Missing SMTP settings.");

          await transporter.sendMail({
            from,
            to: user.email,
            subject: "ตั้งรหัสผ่านใหม่ | Smart Community Health",
            text: `เปิดลิงก์นี้เพื่อตั้งรหัสผ่านใหม่ภายใน 30 นาที\n\n${url}`,
          });
        } catch {
          console.error("Could not send password reset email. Check SMTP settings.");
        }
      },
    },
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

export function getAuth() {
  return auth ??= createAuth();
}
