import { createFileRoute } from "@tanstack/react-router";
import { ManageStudents } from "@/pages/ManageStudents";

export const Route = createFileRoute("/_app/students")({
  head: () => ({
    meta: [
      { title: "Manage Students — Jamia-tul-Madinah Admin" },
      { name: "description", content: "Student enrollment records, QR ID cards and bulk exports." },
      { property: "og:title", content: "Manage Students — Jamia-tul-Madinah Admin" },
      { property: "og:description", content: "Search students, edit records and print QR ID cards." },
    ],
  }),
  component: ManageStudents,
});
