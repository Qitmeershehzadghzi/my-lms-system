import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import MarkAttendance from "@/pages/teacher/MarkAttendance";

export const Route = createFileRoute("/teacher/mark")({
  head: () => ({ meta: [{ title: "Mark Attendance · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher"><MarkAttendance /></DashboardLayout>
    </ProtectedRoute>
  ),
});
