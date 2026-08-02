import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import StudentDashboard from "@/pages/student/Dashboard";

export const Route = createFileRoute("/student/dashboard")({
  head: () => ({ meta: [{ title: "Student Dashboard · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <StudentDashboard />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
