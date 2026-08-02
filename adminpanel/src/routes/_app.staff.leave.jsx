import { createFileRoute } from "@tanstack/react-router";
import { StaffLeave } from "@/pages/StaffLeave";
export const Route = createFileRoute("/_app/staff/leave")({
  head: () => ({
    meta: [
      { title: "Staff Leave — School Admin Portal" },
      { name: "description", content: "Approve or reject leave requests." },
      { property: "og:title", content: "Staff Leave — School Admin Portal" },
      { property: "og:description", content: "Leave requests from teachers and support staff." },
    ],
  }),
  component: StaffLeave,
});
