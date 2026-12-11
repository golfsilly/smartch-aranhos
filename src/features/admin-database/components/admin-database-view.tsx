import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminDatabaseDashboardData } from "../queries";
import { AdminDatabaseDashboard } from "./admin-database-dashboard";

export async function AdminDatabaseView() {
  await requireAdminSession();
  const data = await getAdminDatabaseDashboardData();

  return <AdminDatabaseDashboard data={data} />;
}

export function AdminDatabaseSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="กำลังโหลดหน้าจัดการการเชื่อมต่อฐานข้อมูล"
      className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6"
    >
      <p role="status" className="sr-only">
        กำลังโหลดหน้าจัดการการเชื่อมต่อฐานข้อมูล
      </p>

      <div className="rounded-3xl border border-primary/15 bg-card p-6 sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <Skeleton className="h-6 w-56 rounded-full" />
            <Skeleton className="h-8 w-80 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-11 w-44 rounded-xl" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
      </div>

      <div className="rounded-2xl border border-primary/15 bg-card p-5">
        <Skeleton className="mb-4 h-5 w-52" />
        <div className="grid gap-3 sm:grid-cols-3">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    </section>
  );
}
