import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import PostHomework from "@/pages/teacher/PostHomework";

export const Route = createFileRoute("/teacher/homework")({
  head: () => ({ meta: [{ title: "Post Homework · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <PostHomework />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
