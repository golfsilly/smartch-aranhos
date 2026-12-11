import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { hashPassword } from "better-auth/crypto";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../prisma/generated/client.ts";
import { UserRole } from "../prisma/generated/enums.ts";
import { loadProjectEnv } from "./load-project-env.mjs";

loadProjectEnv();
const { env } = await import("../src/env.ts");

const args = process.argv.slice(2);
const [username, email, name, role = UserRole.user] = args;
const DATABASE_URL = env.DATABASE_URL;
const AUTH_INITIAL_PASSWORD = env.AUTH_INITIAL_PASSWORD;
const roles = Object.values(UserRole);
const usage = `Usage: pnpm auth:create-user USERNAME EMAIL "Full name" [${roles.join("|")}]`;

function promptForPassword() {
  const silentOutput = new Writable({
    write(_chunk, _encoding, callback) {
      callback();
    },
  });
  const terminal = createInterface({ input: process.stdin, output: silentOutput, terminal: true });

  return new Promise((resolve) => {
    terminal.once("close", () => {
      process.stderr.write("\n");
      resolve(undefined);
    });
    terminal.once("SIGINT", () => terminal.close());
    process.stderr.write("Temporary password (6 characters, input hidden): ");
    terminal.question("", (answer) => {
      resolve(answer);
      terminal.close();
    });
  });
}

if (args.length === 1 && username === "--help") {
  console.log(usage);
  process.exit(0);
}

if (
  args.length > 4 ||
  !username ||
  !/^[a-zA-Z0-9_.]{3,30}$/.test(username) ||
  !email ||
  !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
  !name?.trim() ||
  !roles.includes(role)
) {
  console.error(usage);
  process.exit(1);
}

if (!DATABASE_URL) {
  console.error("Set DATABASE_URL before creating an account.");
  process.exit(1);
}

const password = AUTH_INITIAL_PASSWORD ?? (process.stdin.isTTY ? await promptForPassword() : undefined);
if (password?.length !== 6) {
  console.error(password === undefined && !process.stdin.isTTY
    ? "Set a six-character AUTH_INITIAL_PASSWORD when running without a terminal."
    : "The temporary password must be six characters.");
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(DATABASE_URL) });
try {
  const userId = randomUUID();
  await prisma.user.create({
    data: {
      id: userId,
      username: username.toLowerCase(),
      email: email.toLowerCase(),
      name: name.trim(),
      role,
      accounts: { create: {
        id: randomUUID(), accountId: userId, providerId: "credential",
        password: await hashPassword(password),
      } },
    },
  });
  console.log(`Account created with role ${role}.`);
} catch (error) {
  console.error(error?.code === "P2002" ? "Username or email already exists." : "Account creation failed. Check the auth database configuration and migrations.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
