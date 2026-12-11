import { config } from "dotenv";

export function loadProjectEnv() {
  const mode = process.env.NODE_ENV || "development";
  const localFiles = mode === "test" ? [] : [".env.local"];

  config({
    path: [`.env.${mode}.local`, ...localFiles, `.env.${mode}`, ".env"],
    quiet: true,
  });
}
