"use client";

import { BuddhistDatePicker } from "@/components/ui/buddhist-date-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProfileAvatar } from "@/features/profile/profile-avatar";
import { roleLabels } from "@/features/profile/profile-data";
import { formatBuddhistDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  CircleAlert,
  Dices,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlink,
  UserCog,
  UserPlus,
  X,
} from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";
import type { UserRole } from "../../../../prisma/generated/enums";
import {
  createAdminUser,
  deleteAdminUser,
  resetAdminUserPassword,
  revokeAdminUserSessions,
  unlinkAdminUserProvider,
  updateAdminUser,
} from "../actions";
import {
  adminRoleOptions,
  providerLabels,
  type AdminActionResult,
  type AdminUserRecord,
} from "../types";

const inputClass =
  "h-10.5 w-full min-w-0 rounded-xl border border-primary/15 bg-card px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 hover:border-primary/30 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15";

const labelClass = "grid min-w-0 gap-1.5 text-xs font-semibold text-foreground/90";

function generateSixCharPassword(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

function summarizeUserAgent(ua: string | null): {
  label: string;
  isMobile: boolean;
} {
  if (!ua) return { label: "ไม่ระบุอุปกรณ์", isMobile: false };
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = ua.includes("Edg/")
    ? "Microsoft Edge"
    : ua.includes("Chrome/")
      ? "Google Chrome"
      : ua.includes("Firefox/")
        ? "Firefox"
        : ua.includes("Safari/")
          ? "Safari"
          : "เบราว์เซอร์";
  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Mac OS")
      ? "macOS"
      : ua.includes("Android")
        ? "Android"
        : ua.includes("iPhone") || ua.includes("iPad")
          ? "iOS"
          : ua.includes("Linux")
            ? "Linux"
            : "";
  return {
    label: os ? `${browser} · ${os}` : browser,
    isMobile,
  };
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.valueOf())) return "–";
  const dayPart = formatBuddhistDate(iso.slice(0, 10));
  const timePart = new Intl.DateTimeFormat("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Bangkok",
  }).format(date);
  return `${dayPart} ${timePart} น.`;
}

function RoleSelector({
  value,
  onChange,
  disabledAdminLock = false,
}: {
  value: UserRole;
  onChange: (next: UserRole) => void;
  disabledAdminLock?: boolean;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {adminRoleOptions.map((option) => {
        const selected = value === option.value;
        const disabled = disabledAdminLock && option.value !== "admin";
        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(option.value)}
            aria-pressed={selected}
            className={cn(
              "flex flex-col items-start rounded-xl border p-3 text-start transition-all focus-visible:outline-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50",
              selected
                ? "border-primary bg-primary/[0.06] ring-2 ring-primary/15"
                : "border-primary/12 bg-card hover:border-primary/25 hover:bg-muted/40",
            )}
          >
            <span className="flex w-full items-center justify-between gap-2 text-xs font-bold text-foreground">
              {option.label}
              <span
                className={cn(
                  "size-3.5 rounded-full border-2",
                  selected
                    ? "border-primary bg-primary"
                    : "border-muted-foreground/35",
                )}
              />
            </span>
            <span className="mt-1 text-[0.7rem] leading-relaxed text-muted-foreground">
              {option.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function CreateUserDialog({
  open,
  today,
  onOpenChange,
  onSuccess,
}: {
  open: boolean;
  today: string;
  onOpenChange: (open: boolean) => void;
  onSuccess: (message: string) => void;
}) {
  const [role, setRole] = useState<UserRole>("user");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(true);
  const [birthDate, setBirthDate] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set("role", role);
    formData.set("birthDate", birthDate);
    setError("");

    startTransition(async () => {
      const result: AdminActionResult = await createAdminUser(formData);
      if (result.ok) {
        setRole("user");
        setPassword("");
        setBirthDate("");
        onOpenChange(false);
        onSuccess(result.message);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-violet-950/40 supports-backdrop-filter:backdrop-blur-[2px]"
        className="max-h-[calc(100dvh-2rem)] max-w-[min(42rem,calc(100%-1.5rem))] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-3xl p-0 shadow-2xl"
      >
        <DialogHeader className="relative bg-linear-to-br from-primary via-primary to-secondary px-5 py-4 pe-14 text-primary-foreground sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/15">
              <UserPlus aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold tracking-tight sm:text-xl">
                เพิ่มผู้ใช้งานใหม่
              </DialogTitle>
              <DialogDescription className="text-xs text-white/80">
                สร้างบัญชีบุคลากรและกำหนดบทบาท (เลขบัตรประชาชน 13 หลักจะจับคู่กับ Provider ID อัตโนมัติ)
              </DialogDescription>
            </div>
          </div>
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon"
                className="absolute end-4 top-4 size-9 rounded-full border border-white/20 bg-black/15 text-white hover:bg-black/30 hover:text-white"
              />
            }
            aria-label="ปิดหน้าต่าง"
          >
            <X aria-hidden="true" className="size-4" />
          </DialogClose>
        </DialogHeader>

        <form
          id="admin-create-user-form"
          onSubmit={handleSubmit}
          className="min-h-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs font-medium text-destructive"
            >
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          <div className="space-y-3.5">
            <h3 className="text-xs font-bold tracking-wide text-primary uppercase">
              ข้อมูลบัญชีเข้าสู่ระบบ
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className={cn(labelClass, "sm:col-span-2")}>
                ชื่อ-นามสกุล *
                <input
                  name="name"
                  required
                  maxLength={191}
                  placeholder="เช่น พญ.สมใจ รักษาดี"
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                ชื่อผู้ใช้ (Username) *
                <input
                  name="username"
                  required
                  minLength={3}
                  maxLength={30}
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="เช่น somjai.r"
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                อีเมล *
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="somjai@aranhos.go.th"
                  className={inputClass}
                />
              </label>

              <div className="grid gap-1.5 sm:col-span-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="create-user-password"
                    className="text-xs font-semibold text-foreground/90"
                  >
                    รหัสผ่านเริ่มต้น (6 ตัวอักษรตามนโยบายระบบ) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(generateSixCharPassword());
                      setShowPassword(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold text-primary hover:bg-primary/10"
                  >
                    <Dices aria-hidden="true" className="size-3.5" />
                    สุ่มรหัส 6 หลัก
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="create-user-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    maxLength={6}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="กรอกรหัสผ่าน 6 ตัวอักษร"
                    className={cn(inputClass, "pe-10 font-mono tracking-widest")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                    className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="size-4" />
                    ) : (
                      <Eye aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-bold tracking-wide text-primary uppercase">
              บทบาทและสิทธิ์การเข้าถึง
            </h3>
            <RoleSelector value={role} onChange={setRole} />
          </div>

          <div className="space-y-3.5 border-t border-primary/10 pt-4">
            <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              ข้อมูลบุคลากรเพิ่มเติม (ไม่บังคับ)
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className={labelClass}>
                ตำแหน่ง
                <input
                  name="position"
                  maxLength={100}
                  placeholder="เช่น พยาบาลวิชาชีพ"
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                ระดับตำแหน่ง / หน่วยงาน
                <input
                  name="positionLevel"
                  maxLength={100}
                  placeholder="เช่น ชำนาญการ"
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                เลขบัตรประชาชน 13 หลัก
                <input
                  name="nationalId"
                  inputMode="numeric"
                  maxLength={17}
                  placeholder="ใช้เชื่อมกับ Provider ID"
                  className={cn(inputClass, "tabular-nums")}
                />
              </label>

              <label className={labelClass}>
                เบอร์โทร
                <input
                  name="phone"
                  inputMode="tel"
                  maxLength={16}
                  placeholder="08x-xxx-xxxx"
                  className={cn(inputClass, "tabular-nums")}
                />
              </label>

              <div className="sm:col-span-2">
                <div className="overflow-hidden rounded-xl border border-primary/15 bg-muted/25">
                  <BuddhistDatePicker
                    label="วันเกิด (พ.ศ.)"
                    name="birthDate"
                    value={birthDate}
                    max={today}
                    today={today}
                    onChange={setBirthDate}
                  />
                </div>
              </div>
            </div>
          </div>
        </form>

        <DialogFooter className="m-0 border-t border-primary/10 bg-muted/25 px-5 py-3.5 sm:px-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={pending}
            className="rounded-xl"
          >
            ยกเลิก
          </Button>
          <Button
            type="submit"
            form="admin-create-user-form"
            disabled={pending}
            className="gap-2 rounded-xl shadow-md shadow-primary/20"
          >
            {pending && (
              <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
            )}
            สร้างบัญชีผู้ใช้งาน
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditUserDialog({
  user,
  isSelf,
  today,
  onClose,
  onSuccess,
}: {
  user: AdminUserRecord | null;
  isSelf: boolean;
  today: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [role, setRole] = useState<UserRole>(user?.role ?? "user");
  const [birthDate, setBirthDate] = useState(user?.personal.birthDate ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (!user) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const formData = new FormData(event.currentTarget);
    formData.set("userId", user.id);
    formData.set("role", role);
    formData.set("birthDate", birthDate);
    setError("");

    startTransition(async () => {
      const result = await updateAdminUser(formData);
      if (result.ok) {
        onClose();
        onSuccess(result.message);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-violet-950/40 supports-backdrop-filter:backdrop-blur-[2px]"
        className="max-h-[calc(100dvh-2rem)] max-w-[min(42rem,calc(100%-1.5rem))] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-3xl p-0 shadow-2xl"
      >
        <DialogHeader className="relative bg-linear-to-br from-violet-950 to-primary px-5 py-4 pe-14 text-white sm:px-6 sm:py-5">
          <div className="flex items-center gap-3">
            <ProfileAvatar
              src={user.image}
              sizes="44px"
              className="size-11 rounded-xl border border-white/25"
            />
            <div className="min-w-0">
              <DialogTitle className="truncate text-lg font-bold tracking-tight">
                แก้ไขผู้ใช้งาน · {user.name}
              </DialogTitle>
              <DialogDescription className="truncate text-xs text-white/80">
                {user.email}
              </DialogDescription>
            </div>
          </div>
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon"
                className="absolute end-4 top-4 size-9 rounded-full border border-white/20 bg-black/15 text-white hover:bg-black/30 hover:text-white"
              />
            }
            aria-label="ปิดหน้าต่าง"
          >
            <X aria-hidden="true" className="size-4" />
          </DialogClose>
        </DialogHeader>

        <form
          id="admin-edit-user-form"
          onSubmit={handleSubmit}
          className="min-h-0 space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs font-medium text-destructive"
            >
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className={cn(labelClass, "sm:col-span-2")}>
              ชื่อ-นามสกุล *
              <input
                name="name"
                required
                maxLength={191}
                defaultValue={user.name}
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              ชื่อผู้ใช้ (Username)
              <input
                name="username"
                minLength={3}
                maxLength={30}
                autoCapitalize="none"
                spellCheck={false}
                defaultValue={user.username ?? ""}
                placeholder="เว้นว่างหากใช้ OAuth อย่างเดียว"
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              อีเมล *
              <input
                name="email"
                type="email"
                required
                defaultValue={user.email}
                className={inputClass}
              />
            </label>
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-wide text-primary uppercase">
                บทบาทและสิทธิ์การเข้าถึง
              </h3>
              {isSelf && (
                <span className="text-[0.7rem] text-muted-foreground">
                  ป้องกันการลดสิทธิ์ผู้ดูแลระบบของบัญชีตนเอง
                </span>
              )}
            </div>
            <RoleSelector
              value={role}
              onChange={setRole}
              disabledAdminLock={isSelf && user.role === "admin"}
            />
          </div>

          <div className="space-y-3.5 border-t border-primary/10 pt-4">
            <h3 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              ข้อมูลบุคลากร
            </h3>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <label className={labelClass}>
                ตำแหน่ง
                <input
                  name="position"
                  maxLength={100}
                  defaultValue={user.personal.position}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                ระดับตำแหน่ง / หน่วยงาน
                <input
                  name="positionLevel"
                  maxLength={100}
                  defaultValue={user.personal.positionLevel}
                  className={inputClass}
                />
              </label>

              <label className={labelClass}>
                เลขบัตรประชาชน 13 หลัก
                <input
                  name="nationalId"
                  inputMode="numeric"
                  maxLength={17}
                  defaultValue={user.personal.nationalId}
                  className={cn(inputClass, "tabular-nums")}
                />
              </label>

              <label className={labelClass}>
                เบอร์โทร
                <input
                  name="phone"
                  inputMode="tel"
                  maxLength={16}
                  defaultValue={user.personal.phone}
                  className={cn(inputClass, "tabular-nums")}
                />
              </label>

              <div className="sm:col-span-2">
                <div className="overflow-hidden rounded-xl border border-primary/15 bg-muted/25">
                  <BuddhistDatePicker
                    label="วันเกิด (พ.ศ.)"
                    name="birthDate"
                    value={birthDate}
                    max={today}
                    today={today}
                    onChange={setBirthDate}
                  />
                </div>
              </div>
            </div>
          </div>
        </form>

        <DialogFooter className="m-0 border-t border-primary/10 bg-muted/25 px-5 py-3.5 sm:px-6">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={pending}
            className="rounded-xl"
          >
            ยกเลิก
          </Button>
          <Button
            type="submit"
            form="admin-edit-user-form"
            disabled={pending}
            className="gap-2 rounded-xl shadow-md shadow-primary/20"
          >
            {pending ? (
              <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
            ) : (
              <UserCog aria-hidden="true" className="size-4" />
            )}
            บันทึกการเปลี่ยนแปลง
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ResetPasswordDialog({
  user,
  isSelf,
  onClose,
  onSuccess,
}: {
  user: AdminUserRecord | null;
  isSelf: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(true);
  const [revokeSessions, setRevokeSessions] = useState(true);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (!user) return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const formData = new FormData();
    formData.set("userId", user.id);
    formData.set("password", password);
    formData.set("revokeSessions", revokeSessions ? "true" : "false");
    setError("");

    startTransition(async () => {
      const result = await resetAdminUserPassword(formData);
      if (result.ok) {
        onClose();
        onSuccess(result.message);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-violet-950/40 supports-backdrop-filter:backdrop-blur-[2px]"
        className="max-w-[min(29rem,calc(100%-1.5rem))] gap-0 overflow-hidden rounded-3xl p-0 shadow-2xl"
      >
        <DialogHeader className="relative border-b border-primary/10 bg-muted/45 px-5 py-4 pe-14">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent/15 text-accent">
              <KeyRound aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold">
                ตั้งรหัสผ่านใหม่
              </DialogTitle>
              <DialogDescription className="truncate text-xs">
                {user.name} ({user.username ? `@${user.username}` : user.email})
              </DialogDescription>
            </div>
          </div>
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute end-3.5 top-3.5 rounded-full"
              />
            }
            aria-label="ปิดหน้าต่าง"
          >
            <X aria-hidden="true" className="size-4" />
          </DialogClose>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs font-medium text-destructive"
            >
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="reset-user-password"
                className="text-xs font-semibold"
              >
                รหัสผ่านใหม่ (6 ตัวอักษร) *
              </label>
              <button
                type="button"
                onClick={() => {
                  setPassword(generateSixCharPassword());
                  setShowPassword(true);
                }}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.7rem] font-semibold text-primary hover:bg-primary/10"
              >
                <Dices aria-hidden="true" className="size-3.5" />
                สุ่มรหัส
              </button>
            </div>
            <div className="relative">
              <input
                id="reset-user-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                maxLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="กรอก 6 ตัวอักษร"
                className={cn(inputClass, "pe-10 font-mono tracking-widest")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" className="size-4" />
                ) : (
                  <Eye aria-hidden="true" className="size-4" />
                )}
              </button>
            </div>
          </div>

          {!isSelf && (
            <label className="flex items-start gap-2.5 rounded-xl border border-primary/12 bg-muted/30 p-3 text-xs">
              <input
                type="checkbox"
                checked={revokeSessions}
                onChange={(event) => setRevokeSessions(event.target.checked)}
                className="mt-0.5 size-4 accent-primary"
              />
              <span className="leading-relaxed text-muted-foreground">
                <strong className="block font-semibold text-foreground">
                  บังคับออกจากระบบทุกอุปกรณ์
                </strong>
                ยกเลิกเซสชันเดิมทั้งหมดเพื่อให้ผู้ใช้งานเข้าสู่ระบบด้วยรหัสผ่านใหม่
              </span>
            </label>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pending}
              className="rounded-xl"
            >
              ยกเลิก
            </Button>
            <Button
              type="submit"
              disabled={pending || password.length !== 6}
              className="gap-2 rounded-xl"
            >
              {pending && (
                <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
              )}
              ยืนยันตั้งรหัสผ่าน
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SecuritySessionsDialog({
  user,
  onClose,
  onSuccess,
}: {
  user: AdminUserRecord | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [error, setError] = useState("");
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  if (!user) return null;

  async function handleRevoke(sessionId?: string) {
    if (!user) return;
    setError("");
    setPendingKey(sessionId ?? "all");
    try {
      const result = await revokeAdminUserSessions(user.id, sessionId);
      if (result.ok) {
        onSuccess(result.message);
        if (!sessionId) onClose();
      } else {
        setError(result.error);
      }
    } finally {
      setPendingKey(null);
    }
  }

  async function handleUnlink(accountRowId: string) {
    if (!user) return;
    setError("");
    setPendingKey(`unlink:${accountRowId}`);
    try {
      const result = await unlinkAdminUserProvider(user.id, accountRowId);
      if (result.ok) {
        onSuccess(result.message);
      } else {
        setError(result.error);
      }
    } finally {
      setPendingKey(null);
    }
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-violet-950/40 supports-backdrop-filter:backdrop-blur-[2px]"
        className="max-h-[calc(100dvh-2rem)] max-w-[min(38rem,calc(100%-1.5rem))] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-3xl p-0 shadow-2xl"
      >
        <DialogHeader className="relative border-b border-primary/10 bg-muted/45 px-5 py-4 pe-14">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
              <ShieldCheck aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold">
                ความปลอดภัย, OAuth & เซสชัน
              </DialogTitle>
              <DialogDescription className="truncate text-xs">
                {user.name} · {roleLabels[user.role]}
              </DialogDescription>
            </div>
          </div>
          <DialogClose
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                className="absolute end-3.5 top-3.5 rounded-full"
              />
            }
            aria-label="ปิดหน้าต่าง"
          >
            <X aria-hidden="true" className="size-4" />
          </DialogClose>
        </DialogHeader>

        <div className="min-h-0 space-y-5 overflow-y-auto p-5">
          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs font-medium text-destructive"
            >
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          {/* Linked Providers */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-bold tracking-wide text-primary uppercase">
              ช่องทางเข้าสู่ระบบที่เชื่อมโยง ({user.accounts.length})
            </h3>
            <div className="space-y-2">
              {user.accounts.map((account) => {
                const Icon =
                  account.providerId === "providerid"
                    ? ShieldCheck
                    : LockKeyhole;
                const canUnlink =
                  account.providerId !== "credential" && user.accounts.length > 1;
                const isBusy = pendingKey === `unlink:${account.id}`;

                return (
                  <div
                    key={account.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-primary/12 bg-card p-3"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-lg",
                          account.providerId === "providerid"
                            ? "bg-healthcare/12 text-healthcare"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-foreground">
                          {providerLabels[account.providerId] ?? account.providerId}
                        </p>
                        <p className="truncate text-[0.7rem] text-muted-foreground tabular-nums">
                          {account.providerId === "credential"
                            ? `เชื่อมต่อเมื่อ ${formatBuddhistDate(account.createdAt.slice(0, 10))}`
                            : `ID: ${account.accountId}`}
                        </p>
                      </div>
                    </div>
                    {canUnlink && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={Boolean(pendingKey)}
                        onClick={() => void handleUnlink(account.id)}
                        className="h-8 gap-1 rounded-lg border-destructive/20 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        {isBusy ? (
                          <LoaderCircle aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
                        ) : (
                          <Unlink aria-hidden="true" className="size-3.5" />
                        )}
                        ถอดการเชื่อม
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Active Sessions */}
          <section className="space-y-2.5 border-t border-primary/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold tracking-wide text-primary uppercase">
                เซสชันที่กำลังใช้งาน ({user.activeSessions.length})
              </h3>
              {user.activeSessions.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={Boolean(pendingKey)}
                  onClick={() => void handleRevoke()}
                  className="h-7.5 gap-1.5 rounded-lg border-destructive/25 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  {pendingKey === "all" ? (
                    <LoaderCircle aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
                  ) : (
                    <LogOut aria-hidden="true" className="size-3.5" />
                  )}
                  บังคับออกทั้งหมด
                </Button>
              )}
            </div>

            {user.activeSessions.length === 0 ? (
              <p className="rounded-xl border border-dashed border-primary/15 bg-muted/25 p-4 text-center text-xs text-muted-foreground">
                ไม่พบเซสชันที่กำลังออนไลน์อยู่ในขณะนี้
              </p>
            ) : (
              <div className="space-y-2">
                {user.activeSessions.map((session) => {
                  const device = summarizeUserAgent(session.userAgent);
                  const DeviceIcon = device.isMobile ? Smartphone : Laptop;
                  const isBusy = pendingKey === session.id;
                  return (
                    <div
                      key={session.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-primary/12 bg-muted/20 p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid size-8.5 shrink-0 place-items-center rounded-lg bg-healthcare/12 text-healthcare">
                          <DeviceIcon aria-hidden="true" className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {device.label}
                          </p>
                          <p className="truncate text-[0.7rem] text-muted-foreground tabular-nums">
                            {session.ipAddress ? `IP ${session.ipAddress} · ` : ""}
                            หมดอายุ {formatDateTime(session.expiresAt)}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={Boolean(pendingKey)}
                        onClick={() => void handleRevoke(session.id)}
                        className="h-8 shrink-0 rounded-lg px-2 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        {isBusy ? (
                          <LoaderCircle aria-hidden="true" className="size-3.5 motion-safe:animate-spin" />
                        ) : (
                          "ยกเลิก"
                        )}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <DialogFooter className="m-0 border-t border-primary/10 bg-muted/25 px-5 py-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl"
          >
            ปิดหน้าต่าง
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteUserDialog({
  user,
  onClose,
  onSuccess,
}: {
  user: AdminUserRecord | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  if (!user) return null;

  function handleConfirm() {
    if (!user) return;
    setError("");
    startTransition(async () => {
      const result = await deleteAdminUser(user.id);
      if (result.ok) {
        onClose();
        onSuccess(result.message);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <Dialog open={Boolean(user)} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-violet-950/45 supports-backdrop-filter:backdrop-blur-[2px]"
        className="max-w-[min(27rem,calc(100%-1.5rem))] gap-0 overflow-hidden rounded-3xl p-0 shadow-2xl"
      >
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-destructive/12 text-destructive">
              <AlertTriangle aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <DialogTitle className="text-base font-bold text-foreground">
                ยืนยันการลบบัญชีผู้ใช้งาน
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                การลบจะลบข้อมูลโปรไฟล์ เซสชัน และการเชื่อมโยง Provider ID ของบัญชีนี้ถาวร ไม่สามารถกู้คืนได้
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/[0.04] p-3">
            <ProfileAvatar src={user.image} sizes="40px" className="size-10 rounded-xl" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {user.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {user.username ? `@${user.username} · ` : ""}
                {user.email}
              </p>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs font-medium text-destructive"
            >
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pending}
              className="rounded-xl"
            >
              ยกเลิก
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirm}
              disabled={pending}
              className="gap-2 rounded-xl"
            >
              {pending ? (
                <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
              ) : (
                <Trash2 aria-hidden="true" className="size-4" />
              )}
              ลบบัญชีถาวร
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
