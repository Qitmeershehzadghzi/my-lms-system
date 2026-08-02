import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import LessonPlans from "@/pages/teacher/LessonPlans";

export const Route = createFileRoute("/teacher/lesson-plans")({
  head: () => ({ meta: [{ title: "Lesson Plans · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <LessonPlans />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
