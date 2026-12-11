"use client";

import { cn } from "@/lib/utils";
import { Tooltip } from "@base-ui/react/tooltip";
import { ClipboardCheck, Database, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isPathActive } from "./workspace-navigation";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

const adminLinks = [
  {
    href: "/admin/users",
    label: "จัดการผู้ใช้งาน",
    tooltip: "จัดการผู้ใช้งาน (Admin)",
    icon: ShieldCheck,
  },
  {
    href: "/admin/database",
    label: "จัดการฐานข้อมูล",
    tooltip: "จัดการฐานข้อมูล Master/Slave (Admin)",
    icon: Database,
  },
  {
    href: "/admin/audit",
    label: "ประวัติเข้าถึง (Audit)",
    tooltip: "บันทึกการเข้าถึงข้อมูล PDPA / HA (Admin)",
    icon: ClipboardCheck,
  },
] as const;

export function WorkspaceAdminNav({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  if (collapsed) {
    return (
      <div className="space-y-1.5">
        {adminLinks.map(({ href, tooltip, icon: Icon }) => {
          const active = isPathActive(pathname, href);
          return (
            <div key={href} className="flex justify-center">
              <Tooltip.Root>
                <Tooltip.Trigger
                  render={
                    <Link
                      href={href}
                      aria-label={tooltip}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "grid size-10 place-items-center rounded-xl transition-colors motion-reduce:transition-none",
                        active
                          ? "bg-primary/12 text-primary ring-1 ring-primary/20"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        focusRing,
                      )}
                    />
                  }
                >
                  <Icon aria-hidden="true" className="size-4.5" />
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner side="right" sideOffset={10} className="z-50">
                    <Tooltip.Popup className="rounded-lg border border-primary/15 bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg">
                      {tooltip}
                    </Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {adminLinks.map(({ href, label, icon: Icon }) => {
        const active = isPathActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-9.5 items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors motion-reduce:transition-none",
              active
                ? "bg-primary/10 font-semibold text-primary"
                : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
              focusRing,
            )}
          >
            <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
            <span className="truncate">{label}</span>
            <span className="ms-auto rounded bg-primary/10 px-1.5 py-0.5 text-[0.6rem] font-bold tracking-wide text-primary uppercase">
              Admin
            </span>
          </Link>
        );
      })}
    </div>
  );
}
