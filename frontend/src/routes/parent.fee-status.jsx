import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import FeeStatus from "@/pages/parent/FeeStatus";

export const Route = createFileRoute("/parent/fee-status")({
  head: () => ({ meta: [{ title: "Fee Status · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <FeeStatus />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
