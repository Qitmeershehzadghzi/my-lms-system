import { createFileRoute } from "@tanstack/react-router";
import { AttendanceReports } from "@/pages/AttendanceReports";
export const Route = createFileRoute("/_app/reports")({
  head: () => ({
    meta: [
      { title: "Attendance Reports — School Admin Portal" },
      { name: "description", content: "Historical attendance with filters, charts and export." },
      { property: "og:title", content: "Attendance Reports — School Admin Portal" },
      {
        property: "og:description",
        content: "Filterable attendance history with charts and CSV export.",
      },
    ],
  }),
  component: AttendanceReports,
});
