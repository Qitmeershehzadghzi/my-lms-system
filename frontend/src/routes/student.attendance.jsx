import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import MyAttendance from "@/pages/student/MyAttendance";

export const Route = createFileRoute("/student/attendance")({
  head: () => ({ meta: [{ title: "My Attendance · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <MyAttendance />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
