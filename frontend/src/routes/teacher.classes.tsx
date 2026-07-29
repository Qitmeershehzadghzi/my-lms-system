import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import MyClasses from "@/pages/teacher/MyClasses";

export const Route = createFileRoute("/teacher/classes")({
  head: () => ({ meta: [{ title: "My Classes · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher"><MyClasses /></DashboardLayout>
    </ProtectedRoute>
  ),
});
