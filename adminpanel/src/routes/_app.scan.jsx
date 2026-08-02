import { createFileRoute } from "@tanstack/react-router";
import { ScanAttendance } from "@/pages/ScanAttendance";
export const Route = createFileRoute("/_app/scan")({
  head: () => ({
    meta: [
      { title: "Scan Attendance — School Admin Portal" },
      { name: "description", content: "Camera QR attendance station with live feed." },
      { property: "og:title", content: "Scan Attendance — School Admin Portal" },
      {
        property: "og:description",
        content: "Mark student, teacher and staff attendance by QR code.",
      },
    ],
  }),
  component: ScanAttendance,
});
