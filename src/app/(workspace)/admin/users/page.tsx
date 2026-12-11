import { AdminUsersView } from "@/features/admin-users/components/admin-users-view";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "จัดการผู้ใช้งาน",
};

export default function AdminUsersPage() {
  return <AdminUsersView />;
}
