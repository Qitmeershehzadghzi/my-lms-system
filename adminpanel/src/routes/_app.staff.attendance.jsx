import { createFileRoute } from "@tanstack/react-router";
import { StaffAttendance } from "@/pages/StaffAttendance";
export const Route = createFileRoute("/_app/staff/attendance")({
  head: () => ({
    meta: [
      { title: "Staff Attendance — School Admin Portal" },
      { name: "description", content: "Attendance records for support staff." },
      { property: "og:title", content: "Staff Attendance — School Admin Portal" },
      { property: "og:description", content: "View and adjust attendance for non-teaching staff." },
    ],
  }),
  component: StaffAttendance,
});
