"use client";

export function WorkspaceFooter({
  onOpenCommand,
}: {
  onOpenCommand: () => void;
}) {
  return (
    <footer className="border-t border-primary/10 bg-card/75 px-4 py-3.5 text-xs text-muted-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full bg-healthcare"
          />
          <span className="font-semibold text-foreground/85">
            Smart Community Health
          </span>
          <span aria-hidden="true" className="text-muted-foreground/50">
            ·
          </span>
          <span>โรงพยาบาลอรัญประเทศ</span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <p>
            พัฒนาโดย <span className="font-semibold text-primary">Temujin</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
