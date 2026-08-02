import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import GradeHomework from "@/pages/teacher/GradeHomework";

export const Route = createFileRoute("/teacher/grade-homework")({
  head: () => ({ meta: [{ title: "Grade Homework · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <GradeHomework />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
