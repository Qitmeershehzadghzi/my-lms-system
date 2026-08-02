import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import UploadContent from "@/pages/teacher/UploadContent";

export const Route = createFileRoute("/teacher/upload")({
  head: () => ({ meta: [{ title: "Upload Content · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="teacher">
      <DashboardLayout role="teacher">
        <UploadContent />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
