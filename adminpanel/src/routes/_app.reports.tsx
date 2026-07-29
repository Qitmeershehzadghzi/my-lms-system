import { createFileRoute } from "@tanstack/react-router";
import { AttendanceReports } from "@/pages/AttendanceReports";

export const Route = createFileRoute("/_app/reports")({
  head: () => ({
    meta: [
      { title: "Attendance Reports — Jamia-tul-Madinah Admin" },
      { name: "description", content: "Filter attendance history by class, person and date range, with charts and CSV export." },
      { property: "og:title", content: "Attendance Reports — Jamia-tul-Madinah Admin" },
      { property: "og:description", content: "Attendance analytics and exportable reports for the institute." },
    ],
  }),
  component: AttendanceReports,
});
