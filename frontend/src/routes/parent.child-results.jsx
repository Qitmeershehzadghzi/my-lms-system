import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import ChildResults from "@/pages/parent/ChildResults";

export const Route = createFileRoute("/parent/child-results")({
  head: () => ({ meta: [{ title: "Child Results · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <ChildResults />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
