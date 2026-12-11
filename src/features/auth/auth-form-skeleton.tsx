import { Skeleton } from "@/components/ui/skeleton";
import { authModes, type AuthMode } from "./auth-mode";

export function AuthFormSkeleton({ mode }: { mode: AuthMode }) {
  const fields = mode === "forgot" ? ["email"] : ["account", "password"];

  return (
    <section className="space-y-5">
      <p role="status" className="sr-only">กำลังโหลดหน้า{authModes[mode].title}</p>
      <div>
        <Skeleton className="mb-4 size-11 rounded-xl" />
        <Skeleton className="h-9 w-44 bg-primary/15 sm:h-10" />
        <Skeleton className="mt-2 h-4 w-60 max-w-full" />
      </div>
      <div className="grid gap-4">
        {fields.map((field) => (
          <div key={field} className="grid gap-1.5">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-11 rounded-xl" />
          </div>
        ))}
        {mode === "login" && (
          <div className="flex h-8 items-center justify-between gap-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
        )}
        <Skeleton className="h-11 rounded-xl bg-primary/20" />
      </div>
      {mode !== "login" && <Skeleton className="h-5 w-32" />}
    </section>
  );
}
