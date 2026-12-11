import { Skeleton } from "@/components/ui/skeleton";
import { profileImageSource } from "@/features/profile/profile-data";
import { getOptionalSession, requireSession } from "@/lib/auth/session";
import { Suspense, type ReactNode } from "react";
import { UserRole } from "../../../prisma/generated/enums";
import { WorkspaceAccountMenu } from "./workspace-account-menu";
import { WorkspaceAdminNav } from "./workspace-admin-nav";
import { WorkspaceFrame } from "./workspace-frame";

async function WorkspaceAccount() {
  const { user } = await requireSession();

  return (
    <WorkspaceAccountMenu
      name={user.name}
      email={user.email}
      role={user.role}
      image={profileImageSource(user.image)}
    />
  );
}

async function WorkspaceAdminSlot({ collapsed = false }: { collapsed?: boolean }) {
  const session = await getOptionalSession();
  if (!session || session.user.role !== UserRole.admin) return null;

  return <WorkspaceAdminNav collapsed={collapsed} />;
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <WorkspaceFrame
      accountSlot={
        <Suspense
          fallback={
            <Skeleton className="h-11 w-16 shrink-0 rounded-xl min-[480px]:w-40" />
          }
        >
          <WorkspaceAccount />
        </Suspense>
      }
      adminNavSlot={
        <Suspense fallback={null}>
          <WorkspaceAdminSlot />
        </Suspense>
      }
      adminRailSlot={
        <Suspense fallback={null}>
          <WorkspaceAdminSlot collapsed />
        </Suspense>
      }
    >
      {children}
    </WorkspaceFrame>
  );
}
