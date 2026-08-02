import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import MarkAttendance from "@/pages/teacher/MarkAttendance";

export const Route = createFileRoute("/teacher/mark")({
  head: () => ({ meta: [{ title: "Mark Attendance · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <MarkAttendance />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
