import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Notices from "@/pages/parent/Notices";

export const Route = createFileRoute("/parent/notices")({
  head: () => ({ meta: [{ title: "Notices · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <Notices />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
