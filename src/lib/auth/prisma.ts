import { env } from "@/env";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../../prisma/generated/client";

const globalPrisma = globalThis as typeof globalThis & { authPrisma?: PrismaClient };

export function getAuthPrisma() {
  return (globalPrisma.authPrisma ??= new PrismaClient({
    adapter: new PrismaMariaDb(env.DATABASE_URL),
  }));
}
