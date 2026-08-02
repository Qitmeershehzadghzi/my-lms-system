import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Notices from "@/pages/student/Notices";

export const Route = createFileRoute("/student/notices")({
  head: () => ({ meta: [{ title: "Notices · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <Notices />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
