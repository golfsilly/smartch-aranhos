"use client";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";
import type { OAuthAvailability, OAuthProviderKey } from "@/lib/auth/oauth-providers";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { AuthField } from "./auth-field";
import { authModes, type AuthMode } from "./auth-mode";

const modeIcons = { login: LockKeyhole, forgot: Mail, reset: KeyRound };
const textLinkClass = "rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring";

function mapOAuthErrorMessage(code: string | null): string {
  if (!code) return "";
  if (code === "access_denied") {
    return "ยกเลิกการยืนยันตัวตนจากผู้ให้บริการ กรุณาลองใหม่อีกครั้ง";
  }
  if (code === "signup_disabled" || code === "unable_to_create_user") {
    return "ยังไม่มีบัญชีในระบบ หรือปิดการสร้างบัญชีอัตโนมัติ กรุณาติดต่อผู้ดูแลระบบ";
  }
  if (code === "account_not_linked") {
    return "พบบัญชีผู้ใช้งานเดิมในระบบแต่ยังไม่ได้เชื่อมโยงกับผู้ให้บริการนี้ กรุณาติดต่อผู้ดูแลระบบ";
  }
  return "เข้าสู่ระบบผ่านผู้ให้บริการภายนอกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
}

export function AuthForm({
  mode,
  oauthAvailability,
}: {
  mode: AuthMode;
  oauthAvailability?: OAuthAvailability;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const token = search.get("token");
  const oauthQueryError = mode === "login" ? mapOAuthErrorMessage(search.get("error")) : "";
  const [pending, setPending] = useState(false);
  const [oauthPending, setOauthPending] = useState<OAuthProviderKey | null>(null);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const { title, description, submitLabel } = authModes[mode];
  const ModeIcon = modeIcons[mode];
  const missingResetToken = mode === "reset" && !token;
  const activeError = error || oauthQueryError;

  async function signInWithOAuth(provider: OAuthProviderKey) {
    const label = "Provider ID";
    if (!oauthAvailability?.[provider]) {
      const msg = `ยังไม่ได้ตั้งค่าคีย์เชื่อมต่อ ${label} ในไฟล์สภาพแวดล้อม (.env) กรุณาติดต่อผู้ดูแลระบบ`;
      setError(msg);
      toast.error(msg);
      return;
    }

    setError("");
    setOauthPending(provider);
    try {
      const result = await authClient.signIn.social({
        provider,
        callbackURL: "/workspace",
        errorCallbackURL: "/login",
      });
      if (result.error) {
        const msg = `ไม่สามารถเริ่มการเข้าสู่ระบบผ่าน ${label} ได้ กรุณาลองอีกครั้ง`;
        setError(msg);
        toast.error(msg);
        setOauthPending(null);
      }
    } catch {
      const msg = `เกิดข้อผิดพลาดระหว่างเชื่อมต่อ ${label} กรุณาลองอีกครั้ง`;
      setError(msg);
      toast.error(msg);
      setOauthPending(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    setError("");
    setPending(true);

    try {
      if (mode === "login") {
        const result = await authClient.signIn.username({
          username: String(data.get("username")), password, rememberMe: data.has("rememberMe"),
        });
        if (result.error) {
          const msg = result.error.status === 429 ? "ลองเข้าสู่ระบบใหม่ในอีกสักครู่" : "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง";
          setError(msg);
          toast.error(msg);
          return;
        }
        toast.success("เข้าสู่ระบบสำเร็จ");
        router.replace("/workspace");
        router.refresh();
      } else if (mode === "forgot") {
        const result = await authClient.requestPasswordReset({
          email: String(data.get("email")), redirectTo: "/reset-password",
        });
        if (result.error) {
          const msg = "ส่งคำขอไม่สำเร็จ กรุณาลองใหม่ในอีกสักครู่";
          setError(msg);
          toast.error(msg);
          return;
        }
        setSent(true);
        toast.success("ส่งคำขอตั้งรหัสผ่านใหม่แล้ว");
      } else {
        if (!token || password !== data.get("confirmPassword")) {
          const msg = "กรุณายืนยันรหัสผ่านให้ตรงกัน";
          setError(msg);
          toast.error(msg);
          return;
        }
        const result = await authClient.resetPassword({ newPassword: password, token });
        if (result.error) {
          const msg = "ตั้งรหัสผ่านไม่สำเร็จ กรุณาขอลิงก์ใหม่หากลิงก์หมดอายุ";
          setError(msg);
          toast.error(msg);
          return;
        }
        toast.success("ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว");
        router.replace("/login?reset=success");
      }
    } catch {
      const msg = "เกิดข้อผิดพลาด กรุณาลองใหม่";
      setError(msg);
      toast.error(msg);
    } finally {
      setPending(false);
    }
  }

  let fields: ReactNode;
  if (mode === "login") {
    fields = (
      <>
        <AuthField icon={UserRound} label="ชื่อผู้ใช้" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} />
        <AuthField icon={LockKeyhole} label="รหัสผ่าน" name="password" type="password" autoComplete="current-password" minLength={6} maxLength={6} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <label className="inline-flex min-h-8 items-center gap-2 text-muted-foreground">
            <input type="checkbox" name="rememberMe" className="size-4 accent-primary focus-visible:outline-2 focus-visible:outline-ring" /> จดจำฉัน
          </label>
          <Link href="/forgot-password" className={textLinkClass}>ลืมรหัสผ่าน</Link>
        </div>
      </>
    );
  } else if (mode === "forgot") {
    fields = <AuthField icon={Mail} label="อีเมลที่ผูกกับบัญชี" name="email" type="email" autoComplete="email" />;
  } else {
    fields = (
      <>
        <AuthField icon={LockKeyhole} label="รหัสผ่านใหม่ 6 ตัวอักษร" name="password" type="password" autoComplete="new-password" minLength={6} maxLength={6} />
        <AuthField icon={LockKeyhole} label="ยืนยันรหัสผ่านใหม่" name="confirmPassword" type="password" autoComplete="new-password" minLength={6} maxLength={6} />
      </>
    );
  }

  return (
    <section className="space-y-5 text-card-foreground">
      <header>
        <div className="mb-4 grid size-11 place-items-center rounded-xl bg-muted text-primary">
          <ModeIcon aria-hidden="true" className="size-5" />
        </div>
        <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </header>
      {mode === "login" && search.get("reset") === "success" && (
        <p role="status" className="flex items-start gap-2 rounded-xl border border-healthcare/20 bg-healthcare/5 p-3 text-sm">
          <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-healthcare" />
          ตั้งรหัสผ่านใหม่แล้ว กรุณาเข้าสู่ระบบ
        </p>
      )}
      {sent ? (
        <p role="status" className="flex items-start gap-2 rounded-xl border border-healthcare/20 bg-healthcare/5 p-3 text-sm leading-relaxed">
          <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-healthcare" />
          หากอีเมลนี้ผูกกับบัญชี ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ให้
        </p>
      ) : missingResetToken ? (
        <div className="space-y-2 rounded-xl border border-primary/15 bg-muted/45 p-4 text-sm">
          <p>ลิงก์หมดอายุหรือไม่ถูกต้อง</p>
          <Link href="/forgot-password" className={textLinkClass}>ขอลิงก์ตั้งรหัสผ่านใหม่</Link>
        </div>
      ) : (
        <form className="grid gap-4" onSubmit={submit} aria-busy={pending || Boolean(oauthPending)}>
          {fields}
          {activeError && (
            <p role="alert" className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive">
              {activeError}
            </p>
          )}
          <Button type="submit" disabled={pending || Boolean(oauthPending)} size="lg" className="h-11 gap-2 rounded-xl shadow-md shadow-primary/15">
            {pending ? "กำลังดำเนินการ…" : submitLabel}
            {!pending && <ArrowRight aria-hidden="true" />}
          </Button>
        </form>
      )}
      {mode === "login" && (
        <div className="space-y-3 pt-1">
          <div className="relative flex items-center gap-3">
            <span aria-hidden="true" className="h-px flex-1 bg-primary/12" />
            <span className="text-xs font-medium text-muted-foreground">
              หรือเข้าสู่ระบบด้วยบริการภาครัฐ
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-primary/12" />
          </div>

          <div className="grid gap-2.5">
            <button
              type="button"
              disabled={pending || Boolean(oauthPending)}
              onClick={() => void signInWithOAuth("providerid")}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl border p-3 text-start transition-all focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-60",
                oauthAvailability?.providerid
                  ? "border-healthcare/25 bg-healthcare/[0.04] hover:border-healthcare/45 hover:bg-healthcare/[0.09] hover:shadow-sm"
                  : "border-primary/12 bg-muted/35 hover:border-primary/25 hover:bg-muted/55",
              )}
            >
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl border bg-white p-1.5 transition-transform group-hover:scale-[1.04]",
                  oauthAvailability?.providerid
                    ? "border-healthcare/25 shadow-sm shadow-healthcare/15"
                    : "border-primary/15 opacity-80",
                )}
              >
                {oauthPending === "providerid" ? (
                  <LoaderCircle aria-hidden="true" className="size-5 text-healthcare motion-safe:animate-spin" />
                ) : (
                  <Image
                    src="/images/provider-id/providerId.png"
                    alt="โลโก้ Provider ID"
                    width={32}
                    height={32}
                    className="size-full object-contain"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  เข้าสู่ระบบด้วย Provider ID
                  {!oauthAvailability?.providerid && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                      รอตั้งค่า
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block truncate text-[0.7rem] text-muted-foreground">
                  ยืนยันตัวตนบุคลากรสาธารณสุข กระทรวงสาธารณสุข (MOPH)
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-healthcare"
              />
            </button>
          </div>
        </div>
      )}
      {mode !== "login" && (
        <Link href="/login" className={`inline-flex items-center gap-2 text-sm ${textLinkClass}`}>
          <ArrowLeft aria-hidden="true" className="size-4" /> กลับหน้าเข้าสู่ระบบ
        </Link>
      )}
    </section>
  );
}
