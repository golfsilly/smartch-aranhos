import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";

export function BrandMark({
  href = "/",
  compact = false,
  className,
}: {
  href?: "/" | "/workspace";
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={compact ? "Smart Community Health โรงพยาบาลอรัญประเทศ" : undefined}
      className={cn(
        "group/brand inline-flex min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:gap-3",
        className,
      )}
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/15 bg-white shadow-xs transition-transform duration-150 group-hover/brand:scale-[1.03] motion-reduce:transition-none sm:size-11">
        <Image
          src="/images/branding/smartch-logo.png"
          alt=""
          width={36}
          height={36}
          className="size-8 object-contain sm:size-9"
        />
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block truncate text-xs leading-tight font-bold tracking-tight text-foreground sm:text-sm">
            Smart Community Health
          </span>
          <span className="mt-0.5 block truncate text-[0.72rem] leading-tight text-muted-foreground">
            โรงพยาบาลอรัญประเทศ
          </span>
        </span>
      )}
    </Link>
  );
}
