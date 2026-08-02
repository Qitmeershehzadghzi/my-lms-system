import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Timetable from "@/pages/teacher/Timetable";

export const Route = createFileRoute("/teacher/timetable")({
  head: () => ({ meta: [{ title: "My Timetable · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <Timetable />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
