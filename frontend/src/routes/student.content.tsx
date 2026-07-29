import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import ClassContent from "@/pages/student/ClassContent";

export const Route = createFileRoute("/student/content")({
  head: () => ({ meta: [{ title: "Class Content · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student"><ClassContent /></DashboardLayout>
    </ProtectedRoute>
  ),
});
