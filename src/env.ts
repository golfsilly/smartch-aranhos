import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const optionalPort = z.coerce.number().int().min(1).max(65535).optional();
const optionalConnLimit = z.coerce.number().int().min(1).max(50).optional();
const optionalString = z.string().trim().min(1).optional();
const optionalUrl = z.string().trim().url().optional();

export const env = createEnv({
  server: {
    // Core Auth & Prisma Database
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    BETTER_AUTH_URL: z.string().url("BETTER_AUTH_URL must be a valid URL"),
    BETTER_AUTH_SECRET: z
      .string()
      .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),

    // Optional dedicated encryption key for DB passwords stored via /admin/database
    DB_CONFIG_ENCRYPTION_KEY: z.string().min(16).optional(),

    // Password reset SMTP & CLI bootstrap
    SMTP_HOST: optionalString,
    SMTP_PORT: optionalPort,
    SMTP_SECURE: z.enum(["true", "false"]).optional(),
    SMTP_USER: optionalString,
    SMTP_PASSWORD: optionalString,
    SMTP_FROM: optionalString,
    AUTH_SMTP_URL: optionalString,
    AUTH_MAIL_FROM: optionalString,
    AUTH_INITIAL_PASSWORD: z.string().length(6).optional(),

    // OAuth2 policy & MOPH Health ID / Provider ID
    AUTH_OAUTH_ALLOW_AUTO_SIGNUP: z
      .enum(["true", "false"])
      .default("true"),
    HEALTH_ID_CLIENT_ID: optionalString,
    HEALTH_ID_CLIENT_SECRET: optionalString,
    HEALTH_ID_AUTHORIZE_URL: optionalUrl,
    HEALTH_ID_TOKEN_URL: optionalUrl,
    PROVIDER_ID_CLIENT_ID: optionalString,
    PROVIDER_ID_SECRET_KEY: optionalString,
    PROVIDER_ID_TOKEN_URL: optionalUrl,
    PROVIDER_ID_PROFILE_URL: optionalUrl,
    PROVIDER_ID_REDIRECT_URI: optionalUrl,

    // HOSxP primary + explicit Slave / Master defaults
    HOSXP_DB_HOST: optionalString,
    HOSXP_DB_PORT: optionalPort,
    HOSXP_DB_NAME: optionalString,
    HOSXP_DB_USER: optionalString,
    HOSXP_DB_PASSWORD: z.string().min(1).optional(),
    HOSXP_DB_CHARSET: optionalString,

    HOSXP_SLAVE_HOST: optionalString,
    HOSXP_SLAVE_PORT: optionalPort,
    HOSXP_SLAVE_NAME: optionalString,
    HOSXP_SLAVE_USER: optionalString,
    HOSXP_SLAVE_PASSWORD: z.string().min(1).optional(),
    HOSXP_SLAVE_CHARSET: optionalString,
    HOSXP_SLAVE_CONN_LIMIT: optionalConnLimit,

    HOSXP_MASTER_HOST: optionalString,
    HOSXP_MASTER_PORT: optionalPort,
    HOSXP_MASTER_NAME: optionalString,
    HOSXP_MASTER_USER: optionalString,
    HOSXP_MASTER_PASSWORD: z.string().min(1).optional(),
    HOSXP_MASTER_CHARSET: optionalString,
    HOSXP_MASTER_CONN_LIMIT: optionalConnLimit,

    // RCM / E-Claim primary + explicit Slave / Master defaults
    RCM_DB_HOST: optionalString,
    RCM_DB_PORT: optionalPort,
    RCM_DB_NAME: optionalString,
    RCM_DB_USER: optionalString,
    RCM_DB_PASSWORD: z.string().min(1).optional(),
    RCM_DB_CHARSET: optionalString,

    RCM_SLAVE_HOST: optionalString,
    RCM_SLAVE_PORT: optionalPort,
    RCM_SLAVE_NAME: optionalString,
    RCM_SLAVE_USER: optionalString,
    RCM_SLAVE_PASSWORD: z.string().min(1).optional(),
    RCM_SLAVE_CHARSET: optionalString,
    RCM_SLAVE_CONN_LIMIT: optionalConnLimit,

    RCM_MASTER_HOST: optionalString,
    RCM_MASTER_PORT: optionalPort,
    RCM_MASTER_NAME: optionalString,
    RCM_MASTER_USER: optionalString,
    RCM_MASTER_PASSWORD: z.string().min(1).optional(),
    RCM_MASTER_CHARSET: optionalString,
    RCM_MASTER_CONN_LIMIT: optionalConnLimit,
  },

  client: {},

  experimental__runtimeEnv: {},
  emptyStringAsUndefined: true,
  skipValidation: Boolean(process.env.SKIP_ENV_VALIDATION),
});
