import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ProfilePage } from "@/pages/shared/ProfilePage";

export const Route = createFileRoute("/teacher/profile")({
  head: () => ({ meta: [{ title: "Profile · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <ProfilePage subtitle="Your teacher account information." />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
