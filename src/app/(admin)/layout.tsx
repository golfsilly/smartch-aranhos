import Link from "next/link";

export default function AdminLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b border-primary bg-primary text-primary-foreground">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <span className="font-semibold">จัดการระบบ</span>
          <Link
            href="/workspace"
            className="text-sm underline underline-offset-4"
          >
            กลับพื้นที่ทำงาน
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
