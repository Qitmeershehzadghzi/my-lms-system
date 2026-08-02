import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import ParentDashboard from "@/pages/parent/Dashboard";

export const Route = createFileRoute("/parent/dashboard")({
  head: () => ({ meta: [{ title: "Parent Dashboard · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <ParentDashboard />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
