import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import MyQRCard from "@/pages/student/MyQRCard";

export const Route = createFileRoute("/student/qr")({
  head: () => ({ meta: [{ title: "My QR Card · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student">
        <MyQRCard />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
