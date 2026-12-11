import { Skeleton } from "@/components/ui/skeleton";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminUsersData } from "../queries";
import { AdminUsersDashboard } from "./admin-users-dashboard";

export async function AdminUsersView() {
  const session = await requireAdminSession();
  const data = await getAdminUsersData(session.user.id);

  return <AdminUsersDashboard data={data} />;
}

export function AdminUsersSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="กำลังโหลดหน้าจัดการผู้ใช้งาน"
      className="mx-auto w-full max-w-7xl space-y-5 sm:space-y-6"
    >
      <p role="status" className="sr-only">
        กำลังโหลดหน้าจัดการผู้ใช้งาน
      </p>
      <div className="rounded-3xl border border-primary/15 bg-card p-6 sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <Skeleton className="h-6 w-48 rounded-full" />
            <Skeleton className="h-8 w-80 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="flex gap-2.5">
            <Skeleton className="h-11 w-28 rounded-xl" />
            <Skeleton className="h-11 w-40 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-2xl border border-primary/15 bg-card p-4"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="size-9 rounded-xl" />
            </div>
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-3.5 w-44 max-w-full" />
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-primary/15 bg-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-10 w-72 max-w-full rounded-xl" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-28 rounded-xl" />
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-14 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </section>
  );
}
