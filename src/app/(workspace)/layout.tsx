import { WorkspaceShell } from "@/features/workspace/workspace-shell";

export default function WorkspaceLayout({ children }: LayoutProps<"/">) {
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
