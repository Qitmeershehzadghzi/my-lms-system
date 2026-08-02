import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import EnterMarks from "@/pages/teacher/EnterMarks";

export const Route = createFileRoute("/teacher/marks")({
  head: () => ({ meta: [{ title: "Enter Marks · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <EnterMarks />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
