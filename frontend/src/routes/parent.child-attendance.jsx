import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import ChildAttendance from "@/pages/parent/ChildAttendance";

export const Route = createFileRoute("/parent/child-attendance")({
  head: () => ({ meta: [{ title: "Child Attendance · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <ChildAttendance />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
