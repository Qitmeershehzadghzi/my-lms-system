import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { ProfilePage } from "@/pages/shared/ProfilePage";

export const Route = createFileRoute("/student/profile")({
  head: () => ({ meta: [{ title: "Profile · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <ProfilePage subtitle="Your student information." />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
