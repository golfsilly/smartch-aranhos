"use client";

import { Button } from "@/components/ui/button";
import { ProfileAvatar } from "@/features/profile/profile-avatar";
import { roleLabels } from "@/features/profile/profile-data";
import { authClient } from "@/lib/auth/client";
import { Menu } from "@base-ui/react/menu";
import { ChevronDown, ChevronRight, ClipboardCheck, Database, LoaderCircle, LogOut, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import type { UserRole } from "../../../prisma/generated/enums";

export function WorkspaceAccountMenu({ name, email, role, image }: { name: string; email: string; role: UserRole; image: string | null }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign out failed.");
      toast.success("ออกจากระบบเรียบร้อยแล้ว");
      router.replace("/login");
      router.refresh();
    } catch {
      setFailed(true);
      toast.error("ออกจากระบบไม่สำเร็จ กรุณาลองใหม่");
    } finally {
      setPending(false);
    }
  }

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={`เมนูบัญชี ${name}`}
        render={
          <Button
            variant="outline"
            className="group/account h-11 min-w-0 gap-2 rounded-xl border-primary/15 bg-card ps-1.5 pe-2 shadow-sm hover:border-primary/25 hover:bg-muted/50 data-popup-open:border-primary/25 data-popup-open:bg-muted/50 sm:gap-2.5 sm:pe-3"
          />
        }
      >
        <ProfileAvatar src={image} sizes="32px" className="size-8 rounded-lg" />
        <span className="hidden max-w-44 min-w-0 text-start min-[480px]:block lg:max-w-56">
          <span className="block truncate text-sm leading-snug font-semibold">{name}</span>
          <span className="block text-[0.6875rem] leading-tight text-muted-foreground">{roleLabels[role]}</span>
        </span>
        <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground transition-transform group-data-popup-open/account:rotate-180" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={8} collisionPadding={12} className="z-40">
          <Menu.Popup className="w-72 max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-hidden rounded-2xl border border-primary/15 bg-popover text-popover-foreground shadow-xl shadow-primary/15 outline-none motion-safe:transition-[transform,opacity] motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0">
            <Menu.Group>
              <div className="flex min-w-0 items-start gap-3 bg-linear-to-br from-muted/80 to-popover p-4">
                <ProfileAvatar src={image} sizes="40px" className="size-10 rounded-xl border border-primary/10 shadow-sm" />
                <div className="min-w-0 space-y-1">
                  <Menu.GroupLabel className="wrap-break-word text-sm font-semibold">{name}</Menu.GroupLabel>
                  <p className="wrap-break-word text-xs text-muted-foreground">{email}</p>
                  <span className="inline-flex rounded-md bg-primary/10 px-2 py-0.5 text-[0.6875rem] font-medium text-primary">{roleLabels[role]}</span>
                </div>
              </div>
              <Menu.Separator className="h-px bg-primary/10" />
              <div className="space-y-1.5 p-1.5">
                <Menu.LinkItem
                  closeOnClick
                  render={<Link href="/profile" />}
                  className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium outline-none data-highlighted:bg-muted"
                >
                  <UserRound aria-hidden="true" className="size-4 text-primary" />
                  จัดการโปรไฟล์
                  <ChevronRight aria-hidden="true" className="ms-auto size-4 text-muted-foreground" />
                </Menu.LinkItem>
                {role === "admin" && (
                  <>
                    <Menu.LinkItem
                      closeOnClick
                      render={<Link href="/admin/users" />}
                      className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium outline-none data-highlighted:bg-muted"
                    >
                      <ShieldCheck aria-hidden="true" className="size-4 text-primary" />
                      จัดการผู้ใช้งาน
                      <span className="ms-auto rounded bg-primary/10 px-1.5 py-0.5 text-[0.625rem] font-bold text-primary">
                        Admin
                      </span>
                    </Menu.LinkItem>
                    <Menu.LinkItem
                      closeOnClick
                      render={<Link href="/admin/database" />}
                      className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium outline-none data-highlighted:bg-muted"
                    >
                      <Database aria-hidden="true" className="size-4 text-primary" />
                      จัดการฐานข้อมูล
                      <span className="ms-auto rounded bg-primary/10 px-1.5 py-0.5 text-[0.625rem] font-bold text-primary">
                        DB
                      </span>
                    </Menu.LinkItem>
                    <Menu.LinkItem
                      closeOnClick
                      render={<Link href="/admin/audit" />}
                      className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium outline-none data-highlighted:bg-muted"
                    >
                      <ClipboardCheck aria-hidden="true" className="size-4 text-primary" />
                      บันทึกเข้าถึง (PDPA/HA)
                      <span className="ms-auto rounded bg-primary/10 px-1.5 py-0.5 text-[0.625rem] font-bold text-primary">
                        Audit
                      </span>
                    </Menu.LinkItem>
                  </>
                )}
                <Menu.Item
                  closeOnClick={false}
                  disabled={pending}
                  onClick={signOut}
                  className="flex min-h-10 cursor-default items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-destructive outline-none data-highlighted:bg-destructive/10 data-disabled:opacity-55"
                >
                  {pending ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <LogOut aria-hidden="true" className="size-4" />}
                  {pending ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}
                </Menu.Item>
                {failed && <p role="alert" className="px-3 pb-2 text-xs text-destructive">ออกจากระบบไม่สำเร็จ กรุณาลองใหม่</p>}
              </div>
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
