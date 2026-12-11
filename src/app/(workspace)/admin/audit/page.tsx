import { AdminAuditSkeleton } from "@/features/admin-audit/components/admin-audit-skeleton";
import { AdminAuditView } from "@/features/admin-audit/components/admin-audit-view";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "บันทึกการเข้าถึงข้อมูล (PDPA / HA Audit Log)",
};

export default function AdminAuditPage() {
  return (
    <Suspense fallback={<AdminAuditSkeleton />}>
      <AdminAuditView />
    </Suspense>
  );
}
