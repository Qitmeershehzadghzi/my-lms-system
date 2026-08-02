import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import ParentProfile from "@/pages/parent/Profile";

export const Route = createFileRoute("/parent/profile")({
  head: () => ({ meta: [{ title: "Profile · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <ParentProfile />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
