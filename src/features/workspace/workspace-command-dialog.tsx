"use client";

import { cn } from "@/lib/utils";
import { Dialog } from "@base-ui/react/dialog";
import { ArrowRight, CornerDownLeft, Search, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import {
  getSearchableWorkspaceEntries,
  isLinkActive,
  registryAccentStyles,
  registryGroups,
  type SearchableWorkspaceEntry,
} from "./workspace-navigation";

export function WorkspaceCommandDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const allEntries = useMemo(() => getSearchableWorkspaceEntries(), []);

  const filteredEntries = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return allEntries;
    return allEntries.filter((entry) => entry.searchText.includes(normalized));
  }, [allEntries, query]);

  const groupedEntries = useMemo(() => {
    const map = new Map<string, SearchableWorkspaceEntry[]>();
    for (const entry of filteredEntries) {
      const existing = map.get(entry.groupLabel);
      if (existing) {
        existing.push(entry);
      } else {
        map.set(entry.groupLabel, [entry]);
      }
    }
    return Array.from(map, ([groupLabel, items]) => ({ groupLabel, items }));
  }, [filteredEntries]);

  const safeActiveIndex =
    filteredEntries.length === 0
      ? -1
      : Math.min(activeIndex, filteredEntries.length - 1);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setQuery("");
      setActiveIndex(0);
    }
    onOpenChange(nextOpen);
  }

  function selectEntry(entry: SearchableWorkspaceEntry) {
    handleOpenChange(false);
    if (entry.href !== pathname) {
      router.push(entry.href);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (filteredEntries.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredEntries.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + filteredEntries.length) % filteredEntries.length,
      );
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(filteredEntries.length - 1);
    } else if (event.key === "Enter" && safeActiveIndex >= 0) {
      event.preventDefault();
      selectEntry(filteredEntries[safeActiveIndex]);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-foreground/25 backdrop-blur-xs motion-safe:transition-opacity motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:opacity-0" />
        <Dialog.Popup
          initialFocus={inputRef}
          className="fixed inset-x-3 top-[12svh] z-50 mx-auto flex w-auto max-w-xl flex-col overflow-hidden rounded-2xl border border-primary/15 bg-popover text-popover-foreground shadow-2xl shadow-primary/20 outline-none motion-safe:transition-[transform,opacity] motion-safe:data-starting-style:scale-97 motion-safe:data-starting-style:opacity-0 motion-safe:data-ending-style:scale-97 motion-safe:data-ending-style:opacity-0"
        >
          <Dialog.Title className="sr-only">
            ค้นหาทะเบียนและเมนูพื้นที่ทำงาน
          </Dialog.Title>
          <Dialog.Description className="sr-only">
            พิมพ์ชื่อทะเบียน รหัสโรค หรือชื่อหน้าเพื่อเปิดใช้งานอย่างรวดเร็ว
          </Dialog.Description>

          {/* Search Input Header */}
          <div className="flex items-center gap-2.5 border-b border-primary/10 px-4 py-3">
            <Search
              aria-hidden="true"
              className="size-4.5 shrink-0 text-primary"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="ค้นหาทะเบียน, รหัสโรค (เช่น Z515), หรือระบบรายงาน…"
              aria-label="ค้นหาทะเบียนหรือเมนู"
              className="h-8 min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                aria-label="ล้างคำค้นหา"
                className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            )}
            <Dialog.Close
              aria-label="ปิดหน้าต่างค้นหา"
              className="inline-flex h-7 shrink-0 items-center rounded-md border border-primary/15 bg-muted/60 px-2 text-[0.6875rem] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              Esc
            </Dialog.Close>
          </div>

          {/* Results List */}
          <div
            role="listbox"
            aria-label="ผลการค้นหาเมนูและทะเบียน"
            className="max-h-[min(24rem,56svh)] overflow-y-auto overscroll-contain p-2"
          >
            {groupedEntries.length > 0 ? (
              <div className="space-y-3">
                {groupedEntries.map(({ groupLabel, items }) => (
                  <div key={groupLabel} className="space-y-1">
                    <p className="px-2.5 pt-1 text-[0.6875rem] font-semibold text-muted-foreground">
                      {groupLabel}
                    </p>
                    {items.map((entry) => {
                      const flatIndex = filteredEntries.indexOf(entry);
                      const highlighted = flatIndex === safeActiveIndex;
                      const current = isLinkActive(pathname, entry.href);
                      const accent = registryAccentStyles[entry.accent];
                      const EntryIcon = entry.icon;

                      return (
                        <button
                          key={entry.id}
                          type="button"
                          role="option"
                          aria-selected={highlighted}
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={() => selectEntry(entry)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-start transition-colors motion-reduce:transition-none",
                            highlighted
                              ? "bg-muted text-foreground"
                              : "text-foreground/85 hover:bg-muted/60",
                          )}
                        >
                          <span
                            className={cn(
                              "grid size-9 shrink-0 place-items-center rounded-xl",
                              current ? accent.iconBoxActive : accent.iconBox,
                            )}
                          >
                            <EntryIcon aria-hidden="true" className="size-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-sm font-semibold">
                                {entry.label}
                              </span>
                              {current && (
                                <span className="shrink-0 rounded-full bg-primary/12 px-2 py-0.5 text-[0.625rem] font-semibold text-primary">
                                  หน้าปัจจุบัน
                                </span>
                              )}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                              {entry.description}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-opacity",
                              highlighted ? "opacity-100" : "opacity-0",
                            )}
                          >
                            {current ? (
                              <ArrowRight className="size-4" />
                            ) : (
                              <CornerDownLeft className="size-4 text-primary" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-semibold text-foreground">
                  ไม่พบเมนูหรือทะเบียนที่ตรงกับ &ldquo;{query}&rdquo;
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  ลองค้นหาด้วยชื่อทะเบียนภาษาไทย ภาษาอังกฤษ หรือรหัสวินิจฉัย
                </p>
              </div>
            )}
          </div>

          {/* Keyboard Hints Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 bg-muted/40 px-4 py-2.5 text-[0.7rem] text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-primary/15 bg-card px-1.5 py-0.5 font-semibold">
                  ↑↓
                </kbd>
                เลือก
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="rounded border border-primary/15 bg-card px-1.5 py-0.5 font-semibold">
                  ↵
                </kbd>
                เปิดหน้า
              </span>
            </div>
            <span className="tabular-nums">
              ทะเบียนในระบบ {registryGroups.length} รายการ
            </span>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
