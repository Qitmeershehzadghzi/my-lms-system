import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import MyAttendance from "@/pages/teacher/MyAttendance";

export const Route = createFileRoute("/teacher/attendance")({
  head: () => ({ meta: [{ title: "My Attendance · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <MyAttendance />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
