"use client";

import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Collapsible } from "@base-ui/react/collapsible";
import { Menu } from "@base-ui/react/menu";
import { Tooltip } from "@base-ui/react/tooltip";
import {
  Check,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { HosxpStatusBadge } from "./hosxp-status-badge";
import {
  filterRegistryGroups,
  getRegistryCategories,
  isLinkActive,
  isPathActive,
  isRegistryGroupActive,
  registryAccentStyles,
  registryGroups,
  workspaceMainLinks,
  workspaceUtilityLinks,
  type RegistryGroup,
} from "./workspace-navigation";

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

function RailTooltip({
  label,
  shortcut,
  children,
}: {
  label: string;
  shortcut?: string;
  children: ReactNode;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children as React.ReactElement} />
      <Tooltip.Portal>
        <Tooltip.Positioner side="right" sideOffset={10} className="z-50">
          <Tooltip.Popup className="flex items-center gap-2 rounded-lg border border-primary/15 bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg motion-safe:transition-[transform,opacity] motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0">
            <span>{label}</span>
            {shortcut && (
              <kbd className="rounded bg-background/15 px-1.5 py-0.5 text-[0.65rem] font-semibold text-background/90">
                {shortcut}
              </kbd>
            )}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function CollapsedRegistryItem({
  group,
  pathname,
}: {
  group: RegistryGroup;
  pathname: string;
}) {
  const active = isRegistryGroupActive(pathname, group);
  const accent = registryAccentStyles[group.accent];
  const GroupIcon = group.icon;

  return (
    <Menu.Root modal={false}>
      <Tooltip.Root>
        <Tooltip.Trigger
          render={
            <Menu.Trigger
              aria-label={`${group.label} — ${group.thaiLabel}`}
              className={cn(
                "relative mx-auto grid size-11 place-items-center rounded-xl transition-colors motion-reduce:transition-none",
                active
                  ? accent.activeRail
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                focusRing,
              )}
            />
          }
        >
          <GroupIcon aria-hidden="true" className="size-5" />
          {active && (
            <span
              aria-hidden="true"
              className="absolute end-1.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-card"
            />
          )}
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner side="right" sideOffset={10} className="z-50">
            <Tooltip.Popup className="rounded-lg border border-primary/15 bg-foreground px-2.5 py-1.5 text-xs font-medium text-background shadow-lg motion-safe:transition-[transform,opacity] motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0">
              <span className="font-semibold">{group.label}</span>
              <span className="ms-1.5 opacity-80">{group.thaiLabel}</span>
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>

      <Menu.Portal>
        <Menu.Positioner
          side="right"
          align="start"
          sideOffset={12}
          collisionPadding={12}
          className="z-40"
        >
          <Menu.Popup className="w-64 origin-(--transform-origin) overflow-hidden rounded-2xl border border-primary/15 bg-popover text-popover-foreground shadow-xl shadow-primary/15 outline-none motion-safe:transition-[transform,opacity] motion-safe:data-starting-style:scale-95 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0">
            <Menu.Group>
              <div className="flex items-center gap-2.5 bg-linear-to-br from-muted/80 to-popover px-3.5 py-3">
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-lg",
                    active ? accent.iconBoxActive : accent.iconBox,
                  )}
                >
                  <GroupIcon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Menu.GroupLabel className="truncate text-sm font-semibold text-foreground">
                      {group.label}
                    </Menu.GroupLabel>
                    {group.code && (
                      <span
                        className={cn(
                          "shrink-0 rounded-md border px-1.5 py-0.5 text-[0.625rem] leading-none font-semibold",
                          accent.badge,
                        )}
                      >
                        {group.code}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {group.thaiLabel}
                  </p>
                </div>
              </div>
              <Menu.Separator className="h-px bg-primary/10" />
              <div className="space-y-1 p-1.5">
                {group.links.map(({ href, label, icon: LinkIcon }) => {
                  const linkActive = isLinkActive(pathname, href);
                  return (
                    <Menu.LinkItem
                      key={href}
                      closeOnClick
                      render={<Link href={href} />}
                      className={cn(
                        "flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm outline-none data-highlighted:bg-muted",
                        linkActive
                          ? "bg-primary/10 font-semibold text-primary"
                          : "font-medium text-foreground/85",
                      )}
                    >
                      <LinkIcon
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                      <span className="min-w-0 flex-1 truncate">{label}</span>
                      {linkActive && (
                        <Check
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                      )}
                    </Menu.LinkItem>
                  );
                })}
              </div>
            </Menu.Group>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function ExpandedRegistryItem({
  group,
  pathname,
  open,
  onOpenChange,
  onNavigate,
}: {
  group: RegistryGroup;
  pathname: string;
  open: boolean;
  onOpenChange: (nextOpen: boolean) => void;
  onNavigate?: () => void;
}) {
  const active = isRegistryGroupActive(pathname, group);
  const accent = registryAccentStyles[group.accent];
  const GroupIcon = group.icon;

  return (
    <Collapsible.Root open={open} onOpenChange={onOpenChange}>
      <Collapsible.Trigger
        className={cn(
          "group flex min-h-12 w-full items-center gap-2.5 rounded-xl border border-transparent px-2 py-2 text-start transition-colors hover:bg-muted/70 motion-reduce:transition-none",
          active && accent.activeTrigger,
          focusRing,
        )}
      >
        <span
          className={cn(
            "grid size-8.5 shrink-0 place-items-center rounded-xl transition-colors motion-reduce:transition-none",
            active ? accent.iconBoxActive : accent.iconBox,
          )}
        >
          <GroupIcon aria-hidden="true" className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm leading-tight font-semibold text-foreground">
              {group.label}
            </span>
            {group.code && (
              <span
                className={cn(
                  "shrink-0 rounded-md border px-1.5 py-0.5 text-[0.625rem] leading-none font-semibold",
                  accent.badge,
                )}
              >
                {group.code}
              </span>
            )}
          </span>
          <span className="mt-0.5 block truncate text-[0.72rem] leading-tight text-muted-foreground">
            {group.thaiLabel}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="me-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-aria-expanded:rotate-180 motion-reduce:transition-none"
        />
      </Collapsible.Trigger>

      <Collapsible.Panel className="ps-4">
        <ul className="mt-1.5 space-y-1 border-s border-primary/15 ps-2.5 pb-0.5">
          {group.links.map(({ href, label, icon: LinkIcon }) => {
            const linkActive = isLinkActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={linkActive ? "page" : undefined}
                  className={cn(
                    "relative flex min-h-9.5 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[0.84rem] text-foreground/80 transition-colors hover:bg-muted/75 hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:start-0 aria-[current=page]:before:w-0.5 aria-[current=page]:before:rounded-full motion-reduce:transition-none",
                    accent.activeSubLink,
                    accent.activeBar,
                    focusRing,
                  )}
                >
                  <LinkIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

export function WorkspaceSidebarContent({
  collapsed = false,
  onToggleCollapse,
  onOpenCommand,
  onNavigate,
  isDrawer = false,
  adminSlot,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onOpenCommand: () => void;
  onNavigate?: () => void;
  isDrawer?: boolean;
  adminSlot?: ReactNode;
}) {
  const pathname = usePathname();
  const [filterQuery, setFilterQuery] = useState("");
  const [manualOpenState, setManualOpenState] = useState<
    Record<string, boolean>
  >({});

  const filteredGroups = useMemo(
    () => filterRegistryGroups(registryGroups, filterQuery),
    [filterQuery],
  );
  const categories = useMemo(
    () => getRegistryCategories(filteredGroups),
    [filteredGroups],
  );
  const hasMultipleCategories = categories.length > 1;
  const hasMultipleRegistries = registryGroups.length > 1;
  const isFiltering = filterQuery.trim().length > 0;

  function isGroupOpen(group: RegistryGroup): boolean {
    if (isFiltering) return true;
    if (group.id in manualOpenState) return manualOpenState[group.id];
    return isRegistryGroupActive(pathname, group) || registryGroups.length <= 2;
  }

  function handleGroupToggle(groupId: string, nextOpen: boolean) {
    setManualOpenState((prev) => ({ ...prev, [groupId]: nextOpen }));
  }

  const allExpanded =
    filteredGroups.length > 0 && filteredGroups.every((g) => isGroupOpen(g));

  function toggleAllGroups() {
    const nextValue = !allExpanded;
    const nextState: Record<string, boolean> = {};
    for (const group of registryGroups) {
      nextState[group.id] = nextValue;
    }
    setManualOpenState(nextState);
  }

  return (
    <Tooltip.Provider delay={250}>
      <div className="flex h-full flex-col bg-card text-sidebar-foreground">
        {/* Top Brand Area */}
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-primary/10 bg-linear-to-b from-muted/50 to-card",
            collapsed ? "justify-center px-2" : "justify-between gap-2 px-4",
          )}
        >
          {collapsed ? (
            <RailTooltip label="Smart Community Health · รพ.อรัญประเทศ">
              <BrandMark href="/" compact />
            </RailTooltip>
          ) : (
            <BrandMark href="/" className="min-w-0 flex-1" />
          )}
          {isDrawer && onNavigate && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onNavigate}
              aria-label="ปิดเมนู"
              className="size-9 shrink-0 rounded-xl text-muted-foreground hover:text-foreground"
            >
              <X aria-hidden="true" className="size-4.5" />
            </Button>
          )}
        </div>

        {/* Scrollable Navigation Region */}
        <nav
          aria-label="เมนูพื้นที่ทำงาน"
          className={cn(
            "flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain py-4",
            collapsed ? "px-2" : "px-3",
          )}
        >
          {/* Main Links */}
          <div className="space-y-1">
            {collapsed && (
              <div className="mb-2 flex justify-center">
                <RailTooltip label="ค้นหาทะเบียนหรือเมนู" shortcut="Ctrl K">
                  <button
                    type="button"
                    onClick={onOpenCommand}
                    aria-label="ค้นหาทะเบียนหรือเมนู"
                    className={cn(
                      "grid size-11 place-items-center rounded-xl border border-primary/15 bg-muted/50 text-muted-foreground transition-colors hover:border-primary/25 hover:bg-muted hover:text-primary motion-reduce:transition-none",
                      focusRing,
                    )}
                  >
                    <Search aria-hidden="true" className="size-4.5" />
                  </button>
                </RailTooltip>
              </div>
            )}

            {workspaceMainLinks.map(({ href, label, icon: Icon }) => {
              const active = isLinkActive(pathname, href);
              if (collapsed) {
                return (
                  <div key={href} className="flex justify-center">
                    <RailTooltip label={label}>
                      <Link
                        href={href}
                        aria-label={label}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "grid size-11 place-items-center rounded-xl transition-colors motion-reduce:transition-none",
                          active
                            ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                            : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                          focusRing,
                        )}
                      >
                        <Icon aria-hidden="true" className="size-5" />
                      </Link>
                    </RailTooltip>
                  </div>
                );
              }

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-10.5 items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors motion-reduce:transition-none",
                    active
                      ? "bg-primary/10 font-semibold text-primary shadow-2xs"
                      : "text-foreground/80 hover:bg-muted/75 hover:text-foreground",
                    focusRing,
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-lg transition-colors motion-reduce:transition-none",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs shadow-primary/25"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="truncate">{label}</span>
                </Link>
              );
            })}
          </div>

          {/* Registries Section */}
          <div className="flex flex-1 flex-col gap-2.5 border-t border-primary/10 pt-4">
            {collapsed ? (
              <div className="space-y-1.5">
                <p className="text-center text-[0.625rem] font-semibold tracking-wider text-muted-foreground">
                  ทะเบียน
                </p>
                {registryGroups.map((group) => (
                  <div key={group.id} className="flex justify-center">
                    <CollapsedRegistryItem group={group} pathname={pathname} />
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 px-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">
                      ทะเบียนผู้ป่วย
                    </span>
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-muted px-1.5 py-0.5 text-[0.6875rem] leading-none font-semibold text-primary tabular-nums">
                      {registryGroups.length}
                    </span>
                  </div>
                  {hasMultipleRegistries && (
                    <button
                      type="button"
                      onClick={toggleAllGroups}
                      title={
                        allExpanded ? "ย่อทะเบียนทั้งหมด" : "ขยายทะเบียนทั้งหมด"
                      }
                      aria-label={
                        allExpanded ? "ย่อทะเบียนทั้งหมด" : "ขยายทะเบียนทั้งหมด"
                      }
                      className={cn(
                        "inline-flex size-6.5 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                        focusRing,
                      )}
                    >
                      {allExpanded ? (
                        <ChevronsDownUp
                          aria-hidden="true"
                          className="size-3.5"
                        />
                      ) : (
                        <ChevronsUpDown
                          aria-hidden="true"
                          className="size-3.5"
                        />
                      )}
                    </button>
                  )}
                </div>

                {/* Inline Filter Input — keeps sidebar effortless even with 10+ registries */}
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
                  />
                  <input
                    type="search"
                    value={filterQuery}
                    onChange={(event) => setFilterQuery(event.target.value)}
                    placeholder="กรองทะเบียน หรือรหัส..."
                    aria-label="กรองรายชื่อทะเบียน"
                    className={cn(
                      "h-9 w-full rounded-xl border border-primary/12 bg-background/70 ps-8 pe-7 text-xs text-foreground placeholder:text-muted-foreground/80 transition-colors hover:border-primary/20 focus:border-primary/35 focus:bg-card",
                      focusRing,
                    )}
                  />
                  {isFiltering && (
                    <button
                      type="button"
                      onClick={() => setFilterQuery("")}
                      aria-label="ล้างคำค้นหาทะเบียน"
                      className="absolute end-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  )}
                </div>

                {/* Registry List */}
                {categories.length > 0 ? (
                  <div className="space-y-3.5">
                    {categories.map(({ category, groups }) => (
                      <div key={category} className="space-y-1.5">
                        {hasMultipleCategories && (
                          <p className="px-2 text-[0.6875rem] font-semibold text-muted-foreground/80">
                            {category}
                          </p>
                        )}
                        <div className="space-y-1">
                          {groups.map((group) => (
                            <ExpandedRegistryItem
                              key={group.id}
                              group={group}
                              pathname={pathname}
                              open={isGroupOpen(group)}
                              onOpenChange={(nextOpen) =>
                                handleGroupToggle(group.id, nextOpen)
                              }
                              onNavigate={onNavigate}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-primary/20 bg-muted/35 px-3 py-5 text-center">
                    <p className="text-xs font-medium text-foreground">
                      ไม่พบทะเบียนที่ค้นหา
                    </p>
                    <p className="mt-1 text-[0.72rem] text-muted-foreground">
                      ลองค้นด้วยชื่อทะเบียนหรือรหัสโรค
                    </p>
                    <button
                      type="button"
                      onClick={() => setFilterQuery("")}
                      className="mt-2.5 inline-flex items-center rounded-lg bg-card px-2.5 py-1 text-xs font-semibold text-primary shadow-2xs ring-1 ring-primary/15 hover:bg-muted"
                    >
                      แสดงทั้งหมด
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </nav>

        {/* Bottom Pinned Utility Strip */}
        <div
          className={cn(
            "shrink-0 border-t border-primary/10 bg-muted/25",
            collapsed ? "space-y-2 px-2 py-3" : "space-y-2 p-3",
          )}
        >
          {adminSlot}
          {workspaceUtilityLinks.map(({ href, label, icon: Icon }) => {
            const active = isPathActive(pathname, href);
            if (collapsed) {
              return (
                <div key={href} className="flex justify-center">
                  <RailTooltip label={label}>
                    <Link
                      href={href}
                      aria-label={label}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "grid size-10 place-items-center rounded-xl transition-colors motion-reduce:transition-none",
                        active
                          ? "bg-primary/12 text-primary ring-1 ring-primary/20"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        focusRing,
                      )}
                    >
                      <Icon aria-hidden="true" className="size-4.5" />
                    </Link>
                  </RailTooltip>
                </div>
              );
            }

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
                <Icon aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}

          {!isDrawer && onToggleCollapse && (
            <div
              className={cn(
                "flex items-center",
                collapsed
                  ? "flex-col justify-center gap-1.5"
                  : "justify-between gap-2 pt-1",
              )}
            >
              <HosxpStatusBadge collapsed={collapsed} />

              <RailTooltip
                label={collapsed ? "ขยายแถบเมนูด้านข้าง" : "ย่อแถบเมนูด้านข้าง"}
                shortcut="Ctrl B"
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onToggleCollapse}
                  aria-label={
                    collapsed ? "ขยายแถบเมนูด้านข้าง" : "ย่อแถบเมนูด้านข้าง"
                  }
                  className={cn(
                    "size-8.5 shrink-0 rounded-xl text-muted-foreground hover:bg-card hover:text-foreground",
                    collapsed && "size-10",
                  )}
                >
                  {collapsed ? (
                    <PanelLeftOpen aria-hidden="true" className="size-4" />
                  ) : (
                    <PanelLeftClose aria-hidden="true" className="size-4" />
                  )}
                </Button>
              </RailTooltip>
            </div>
          )}
          {isDrawer && (
            <div className="flex items-center pt-1">
              <HosxpStatusBadge />
            </div>
          )}
        </div>
      </div>
    </Tooltip.Provider>
  );
}
