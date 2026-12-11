import { BrandMark } from "@/components/brand-mark";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-[radial-gradient(ellipse_at_top_left,var(--muted),var(--card)_65%)]">
      <header className="mx-auto flex h-[4.5rem] w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <BrandMark />
        <Link href="/" className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-1 py-2 text-xs font-semibold text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-ring sm:gap-2 sm:text-sm">
          <ArrowLeft aria-hidden="true" className="size-4" /> หน้าแรก
        </Link>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center px-4 pt-3 pb-8 sm:px-8 sm:py-8">
        <div className="isolate overflow-hidden rounded-[1.75rem] border border-primary/10 bg-card shadow-[0_22px_65px_-35px] shadow-primary/35 md:grid md:min-h-[34rem] md:grid-cols-[1.06fr_1fr]">
          <div className="relative h-36 overflow-hidden bg-muted sm:h-48 md:h-auto">
            <Image
              src="/images/branding/Thai-Home-Visit-Healthcare-Scene-3.png"
              alt="พยาบาลชุมชนพูดคุยกับผู้สูงอายุระหว่างเยี่ยมบ้าน"
              fill
              sizes="(min-width: 1152px) 560px, (min-width: 768px) 50vw, (min-width: 640px) calc(100vw - 64px), calc(100vw - 32px)"
              className="object-cover object-[center_36%] md:object-center"
              fetchPriority="high"
            />
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-violet-950/35 via-transparent md:from-violet-950/95 md:via-violet-950/10" />
            <div className="absolute inset-x-0 bottom-0 hidden p-8 text-white md:block lg:p-10">
              <p className="text-2xl leading-snug font-semibold lg:text-3xl">สุขภาพชุมชน<br />เริ่มจากการดูแลใกล้บ้าน</p>
            </div>
          </div>
          <div className="grid min-w-0 items-center px-5 py-7 sm:px-10 sm:py-10">
            <div className="mx-auto w-full max-w-sm">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
