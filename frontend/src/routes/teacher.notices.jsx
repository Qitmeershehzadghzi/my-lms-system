import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Notices from "@/pages/teacher/Notices";

export const Route = createFileRoute("/teacher/notices")({
  head: () => ({ meta: [{ title: "Notices · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <Notices />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
