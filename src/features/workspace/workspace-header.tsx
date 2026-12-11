"use client";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, type ReactNode } from "react";
import {
  registryAccentStyles,
  resolveWorkspaceRouteMeta,
} from "./workspace-navigation";

export function WorkspaceHeader({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onOpenMobile,
  onOpenCommand,
  accountSlot,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  onOpenCommand: () => void;
  accountSlot: ReactNode;
}) {
  const pathname = usePathname();
  const routeMeta = resolveWorkspaceRouteMeta(pathname);
  const accent = registryAccentStyles[routeMeta.accent];
  const RouteIcon = routeMeta.icon;

  return (
    <header className="sticky top-0 z-20 border-b border-primary/10 bg-card/85 backdrop-blur-md supports-backdrop-filter:bg-card/80">
      <div className="flex h-16 items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-7">
        {/* Left: Mobile Drawer Trigger + Brand OR Desktop Collapse + Dynamic Breadcrumbs */}
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          {/* Mobile Controls */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onOpenMobile}
            aria-label="เปิดเมนูพื้นที่ทำงาน"
            aria-expanded={mobileOpen}
            className="size-10 shrink-0 rounded-xl border-primary/15 bg-card text-foreground hover:bg-muted lg:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </Button>
          <BrandMark href="/workspace" className="min-w-0 lg:hidden" />

          {/* Desktop Controls & Contextual Breadcrumbs */}
          <div className="hidden min-w-0 items-center gap-3 lg:flex">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              title={
                collapsed
                  ? "ขยายแถบเมนูด้านข้าง (Ctrl+B)"
                  : "ย่อแถบเมนูด้านข้าง (Ctrl+B)"
              }
              aria-label={
                collapsed ? "ขยายแถบเมนูด้านข้าง" : "ย่อแถบเมนูด้านข้าง"
              }
              aria-expanded={!collapsed}
              className="size-9 shrink-0 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              {collapsed ? (
                <PanelLeftOpen aria-hidden="true" className="size-4.5" />
              ) : (
                <PanelLeftClose aria-hidden="true" className="size-4.5" />
              )}
            </Button>

            <span
              aria-hidden="true"
              className="h-5 w-px shrink-0 bg-primary/12"
            />

            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-lg",
                  accent.iconBox,
                )}
              >
                <RouteIcon aria-hidden="true" className="size-4" />
              </span>

              <nav
                aria-label="ตำแหน่งหน้าปัจจุบัน"
                className="flex min-w-0 items-center gap-1 text-sm"
              >
                <ol className="flex min-w-0 items-center gap-1">
                  {routeMeta.breadcrumbs.map((crumb, index) => {
                    const isLast = index === routeMeta.breadcrumbs.length - 1;
                    return (
                      <Fragment key={`${crumb.label}-${index}`}>
                        {index > 0 && (
                          <li aria-hidden="true" className="shrink-0 text-muted-foreground/60">
                            <ChevronRight className="size-3.5" />
                          </li>
                        )}
                        <li className="min-w-0">
                          {crumb.href && !isLast ? (
                            <Link
                              href={crumb.href}
                              className="block truncate rounded-md px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              {crumb.label}
                            </Link>
                          ) : (
                            <span
                              aria-current={isLast ? "page" : undefined}
                              className={cn(
                                "block truncate px-1.5 py-0.5",
                                isLast
                                  ? "font-semibold text-foreground"
                                  : "text-muted-foreground",
                              )}
                            >
                              {crumb.label}
                            </span>
                          )}
                        </li>
                      </Fragment>
                    );
                  })}
                </ol>
              </nav>

              {routeMeta.code && (
                <span
                  className={cn(
                    "hidden shrink-0 rounded-md border px-2 py-0.5 text-[0.6875rem] leading-none font-semibold xl:inline-flex",
                    accent.badge,
                  )}
                >
                  {routeMeta.code}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Quick Registry Search + Account Menu */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* Desktop / Tablet Quick Switcher Trigger */}
          <button
            type="button"
            onClick={onOpenCommand}
            aria-label="ค้นหาทะเบียนหรือเมนู (Ctrl+K)"
            className="hidden h-10 items-center gap-2.5 rounded-xl border border-primary/15 bg-muted/45 ps-3 pe-2 text-sm text-muted-foreground transition-colors hover:border-primary/25 hover:bg-muted/80 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:inline-flex xl:w-64"
          >
            <Search aria-hidden="true" className="size-4 shrink-0 text-primary/80" />
            <span className="min-w-0 flex-1 truncate text-start text-xs">
              ค้นหาทะเบียน หรือเมนู…
            </span>
            <kbd className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-primary/15 bg-card px-1.5 py-0.5 text-[0.65rem] font-semibold text-muted-foreground shadow-2xs">
              Ctrl K
            </kbd>
          </button>

          {/* Compact Search Icon Button (< md) */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onOpenCommand}
            aria-label="ค้นหาทะเบียนหรือเมนู"
            className="size-10 rounded-xl border-primary/15 bg-card text-muted-foreground hover:bg-muted hover:text-primary md:hidden"
          >
            <Search aria-hidden="true" className="size-4.5" />
          </Button>

          <span
            aria-hidden="true"
            className="hidden h-6 w-px bg-primary/12 sm:block"
          />

          {accountSlot}
        </div>
      </div>

      {/* Subtle Mobile Contextual Sub-strip when inside a Registry or Sub-page */}
      {routeMeta.activeRegistry && (
        <div className="flex items-center justify-between gap-2 border-t border-primary/8 bg-muted/35 px-3.5 py-1.5 text-xs lg:hidden">
          <div className="flex min-w-0 items-center gap-1.5">
            <RouteIcon aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
            <span className="truncate font-semibold text-foreground">
              {routeMeta.activeRegistry.label}
            </span>
            <ChevronRight
              aria-hidden="true"
              className="size-3 shrink-0 text-muted-foreground"
            />
            <span className="truncate text-muted-foreground">
              {routeMeta.title}
            </span>
          </div>
          {routeMeta.code && (
            <span
              className={cn(
                "shrink-0 rounded-md border px-1.5 py-0.5 text-[0.625rem] leading-none font-semibold",
                accent.badge,
              )}
            >
              {routeMeta.code}
            </span>
          )}
        </div>
      )}
    </header>
  );
}
