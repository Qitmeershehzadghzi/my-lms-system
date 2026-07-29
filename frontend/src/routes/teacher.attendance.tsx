import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import MyAttendance from "@/pages/student/MyAttendance"; // shared history view

export const Route = createFileRoute("/teacher/attendance")({
  head: () => ({ meta: [{ title: "My Attendance · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher"><MyAttendance /></DashboardLayout>
    </ProtectedRoute>
  ),
});
