import { AuthForm } from "@/features/auth/auth-form";
import { authModes } from "@/features/auth/auth-mode";
import { getOAuthAvailability } from "@/lib/auth/oauth-providers";
import { getOptionalSession } from "@/lib/auth/session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: authModes.login.title };

export default async function LoginPage() {
  if (await getOptionalSession()) redirect("/workspace");

  return <AuthForm mode="login" oauthAvailability={getOAuthAvailability()} />;
}
