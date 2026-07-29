import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import { ProfilePage } from "@/pages/shared/ProfilePage";

export const Route = createFileRoute("/student/profile")({
  head: () => ({ meta: [{ title: "Profile · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student"><ProfilePage subtitle="Your student information." /></DashboardLayout>
    </ProtectedRoute>
  ),
});
