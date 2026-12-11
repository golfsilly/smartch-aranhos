import { defineConfig } from "prisma/config";
import { loadProjectEnv } from "./scripts/load-project-env.mjs";

loadProjectEnv();
const { env } = await import("./src/env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env.DATABASE_URL },
});
