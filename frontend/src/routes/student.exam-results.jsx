import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import ExamResults from "@/pages/student/ExamResults";

export const Route = createFileRoute("/student/exam-results")({
  head: () => ({ meta: [{ title: "Exam Results · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <ExamResults />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
