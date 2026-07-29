import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import TeacherDashboard from "@/pages/teacher/Dashboard";

export const Route = createFileRoute("/teacher/dashboard")({
  head: () => ({ meta: [{ title: "Teacher Dashboard · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher"><TeacherDashboard /></DashboardLayout>
    </ProtectedRoute>
  ),
});
