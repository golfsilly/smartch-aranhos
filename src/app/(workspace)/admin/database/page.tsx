import { AdminDatabaseView } from "@/features/admin-database/components/admin-database-view";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "จัดการการเชื่อมต่อฐานข้อมูล",
};

export default function AdminDatabasePage() {
  return <AdminDatabaseView />;
}
