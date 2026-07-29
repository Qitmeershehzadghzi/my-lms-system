import { createFileRoute } from "@tanstack/react-router";
import { ScanAttendance } from "@/pages/ScanAttendance";

export const Route = createFileRoute("/_app/scan")({
  head: () => ({
    meta: [
      { title: "Scan Attendance — Jamia-tul-Madinah Admin" },
      { name: "description", content: "Live QR attendance station for students and teachers." },
      { property: "og:title", content: "Scan Attendance — Jamia-tul-Madinah Admin" },
      { property: "og:description", content: "Mark attendance instantly with QR ID card scanning." },
    ],
  }),
  component: ScanAttendance,
});
