import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Timetable from "@/pages/student/Timetable";

export const Route = createFileRoute("/student/timetable")({
  head: () => ({ meta: [{ title: "Timetable · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <Timetable />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
