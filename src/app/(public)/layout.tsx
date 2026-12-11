import { BrandMark } from "@/components/brand-mark";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { profileImageSource } from "@/features/profile/profile-data";
import { WorkspaceAccountMenu } from "@/features/workspace/workspace-account-menu";
import { getOptionalSession } from "@/lib/auth/session";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

async function PublicAccount() {
  const session = await getOptionalSession();
  if (session) {
    const { user } = session;
    return (
      <WorkspaceAccountMenu
        name={user.name}
        email={user.email}
        role={user.role}
        image={profileImageSource(user.image)}
      />
    );
  }

  return (
    <Link
      href="/login"
      className={buttonVariants({
        variant: "outline",
        className:
          "h-9 rounded-full border-primary/20 px-3 text-primary sm:h-10 sm:gap-2 sm:px-4",
      })}
    >
      เข้าสู่ระบบ <ArrowRight aria-hidden="true" className="hidden sm:block" />
    </Link>
  );
}

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-primary/10 bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
          <BrandMark />
          <div className="flex items-center gap-6">
            <nav
              aria-label="ลิงก์ส่วนเนื้อหาหน้าแรก"
              className="hidden items-center gap-5 text-sm font-medium text-muted-foreground md:flex"
            >
              <a
                href="#capabilities"
                className="transition-colors hover:text-primary"
              >
                ความสามารถระบบ
              </a>
              <a
                href="#registries"
                className="transition-colors hover:text-primary"
              >
                ทะเบียนผู้ป่วย
              </a>
              <a
                href="#security"
                className="transition-colors hover:text-primary"
              >
                ความปลอดภัย
              </a>
            </nav>
            <Suspense
              fallback={
                <Skeleton className="h-9 w-20 rounded-full sm:h-10 sm:w-28" />
              }
            >
              <PublicAccount />
            </Suspense>
          </div>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="border-t border-primary/10 bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-foreground">
              Smart Community Health
            </span>
            <span aria-hidden="true">·</span>
            <span>โรงพยาบาลอรัญประเทศ จังหวัดสระแก้ว</span>
          </div>
          <p className="text-xs text-muted-foreground">
            พัฒนาโดย{" "}
            <span className="font-semibold text-primary">Temujin</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
