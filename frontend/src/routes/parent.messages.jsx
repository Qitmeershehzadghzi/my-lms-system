import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import MessagesTeacher from "@/pages/parent/MessagesTeacher";

export const Route = createFileRoute("/parent/messages")({
  head: () => ({ meta: [{ title: "Messages · [School Name]" }] }),
  component: () => (
    <ProtectedRoute role="parent">
      <DashboardLayout role="parent">
        <MessagesTeacher />
      </DashboardLayout>
    </ProtectedRoute>
  ),
});
