import { ActionQueueSkeleton } from "@/features/action-queue/components/action-queue-skeleton";
import { ActionQueueView } from "@/features/action-queue/components/action-queue-view";
import type { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "คิวติดตามผู้ป่วยขาดเยี่ยมบ้าน / ขาดนัด (Action Queue)",
};

export default function ActionQueuePage() {
  return (
    <Suspense fallback={<ActionQueueSkeleton />}>
      <ActionQueueView />
    </Suspense>
  );
}
