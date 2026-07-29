import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/routes-lib/ProtectedRoute";
import MyQRCard from "@/pages/student/MyQRCard";

export const Route = createFileRoute("/student/qr")({
  head: () => ({ meta: [{ title: "My QR Card · Jamia-tul-Madinah" }] }),
  component: () => (
    <ProtectedRoute role="student">
      <DashboardLayout role="student"><MyQRCard /></DashboardLayout>
    </ProtectedRoute>
  ),
});
