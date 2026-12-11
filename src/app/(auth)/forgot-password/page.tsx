import { AuthForm } from "@/features/auth/auth-form";
import { authModes } from "@/features/auth/auth-mode";
import type { Metadata } from "next";

export const metadata: Metadata = { title: authModes.forgot.title };

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot" />;
}
