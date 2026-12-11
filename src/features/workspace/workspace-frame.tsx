"use client";

import { cn } from "@/lib/utils";
import { Dialog } from "@base-ui/react/dialog";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { WorkspaceCommandDialog } from "./workspace-command-dialog";
import { WorkspaceFooter } from "./workspace-footer";
import { WorkspaceHeader } from "./workspace-header";
import { WorkspaceSidebarContent } from "./workspace-sidebar";

const SIDEBAR_STORAGE_KEY = "smartch:workspace-sidebar-collapsed";
const SIDEBAR_CHANGE_EVENT = "smartch:workspace-sidebar-change";

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

function subscribeSidebarState(onStoreChange: () => void) {
  function handleStorage(event: StorageEvent) {
    if (event.key === null || event.key === SIDEBAR_STORAGE_KEY) {
      onStoreChange();
    }
  }

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

function writeSidebarCollapsed(nextCollapsed: boolean) {
  try {
    window.localStorage.setItem(
      SIDEBAR_STORAGE_KEY,
      nextCollapsed ? "1" : "0",
    );
  } catch {
    // Ignore storage errors in restricted environments.
  }
  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
}

export function WorkspaceFrame({
  accountSlot,
  adminNavSlot,
  adminRailSlot,
  children,
}: {
  accountSlot: ReactNode;
  adminNavSlot?: ReactNode;
  adminRailSlot?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const collapsed = useSyncExternalStore(
    subscribeSidebarState,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot,
  );
  const [drawerOpenedAt, setDrawerOpenedAt] = useState<string | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);

  const mobileOpen = drawerOpenedAt === pathname;

  function setMobileOpen(nextOpen: boolean) {
    setDrawerOpenedAt(nextOpen ? pathname : null);
  }

  function toggleCollapse() {
    writeSidebarCollapsed(!getSidebarCollapsedSnapshot());
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();

      if (key === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (key === "b" && !isEditableTarget(event.target)) {
        event.preventDefault();
        writeSidebarCollapsed(!getSidebarCollapsedSnapshot());
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="flex min-h-svh bg-background">
      {/* Accessible Skip Link */}
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Desktop Full-Height Sticky Sidebar */}
      <aside
        aria-label="แถบนำทางพื้นที่ทำงาน"
        className={cn(
          "hidden shrink-0 border-e border-primary/10 motion-safe:transition-[width] motion-safe:duration-200 lg:sticky lg:top-0 lg:block lg:h-svh print:hidden",
          collapsed ? "w-[4.75rem]" : "w-[17rem]",
        )}
      >
        <WorkspaceSidebarContent
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          onOpenCommand={() => setCommandOpen(true)}
          adminSlot={collapsed ? adminRailSlot : adminNavSlot}
        />
      </aside>

      {/* Mobile Slide-Over Navigation Drawer (Base UI Dialog) */}
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="fixed inset-0 z-40 bg-foreground/25 backdrop-blur-xs lg:hidden motion-safe:transition-opacity motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0" />
          <Dialog.Popup className="fixed inset-y-0 start-0 z-50 w-[18rem] max-w-[86vw] border-e border-primary/15 bg-card shadow-2xl shadow-primary/20 outline-none lg:hidden motion-safe:transition-transform motion-safe:duration-200 motion-safe:data-starting-style:-translate-x-full motion-safe:data-ending-style:-translate-x-full">
            <Dialog.Title className="sr-only">เมนูพื้นที่ทำงาน</Dialog.Title>
            <Dialog.Description className="sr-only">
              เลือกทะเบียนผู้ป่วยและเมนูในพื้นที่ทำงาน
            </Dialog.Description>
            <WorkspaceSidebarContent
              isDrawer
              onOpenCommand={() => {
                setMobileOpen(false);
                setCommandOpen(true);
              }}
              onNavigate={() => setMobileOpen(false)}
              adminSlot={adminNavSlot}
            />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>

      {/* Right Column: Sticky Glass Header + Main Content + Clinical Footer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="print:hidden">
          <WorkspaceHeader
            collapsed={collapsed}
            mobileOpen={mobileOpen}
            onToggleCollapse={toggleCollapse}
            onOpenMobile={() => setMobileOpen(true)}
            onOpenCommand={() => setCommandOpen(true)}
            accountSlot={accountSlot}
          />
        </div>

        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8 print:p-0"
        >
          {children}
        </main>

        <div className="print:hidden">
          <WorkspaceFooter onOpenCommand={() => setCommandOpen(true)} />
        </div>
      </div>

      {/* Global Quick Switcher / Command Palette (Ctrl+K) */}
      <WorkspaceCommandDialog
        open={commandOpen}
        onOpenChange={setCommandOpen}
      />
    </div>
  );
}
