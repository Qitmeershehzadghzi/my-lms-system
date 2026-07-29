import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import { ProfilePage } from "@/pages/shared/ProfilePage";

export const Route = createFileRoute("/teacher/profile")({
  head: () => ({ meta: [{ title: "Profile · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher"><ProfilePage subtitle="Your teaching profile." /></DashboardLayout>
    </ProtectedRoute>
  ),
});
