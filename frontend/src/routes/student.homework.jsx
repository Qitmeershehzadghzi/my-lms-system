import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import Homework from "@/pages/student/Homework";

export const Route = createFileRoute("/student/homework")({
  head: () => ({ meta: [{ title: "Homework · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <Homework />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
