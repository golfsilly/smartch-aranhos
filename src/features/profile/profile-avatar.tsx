import { cn } from "@/lib/utils";
import { UserRound } from "lucide-react";
import Image from "next/image";

export function ProfileAvatar({ src, className, sizes = "112px" }: {
  src: string | null;
  className?: string;
  sizes?: string;
}) {
  return (
    <span aria-hidden="true" className={cn(
      "relative grid shrink-0 place-items-center overflow-hidden bg-linear-to-br from-primary/15 to-muted text-primary",
      className,
    )}>
      {src ? (
        <Image src={src} alt="" fill unoptimized sizes={sizes} className="object-cover" />
      ) : (
        <UserRound className="size-1/2" />
      )}
    </span>
  );
}
