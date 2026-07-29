import { createFileRoute } from "@tanstack/react-router";
import { ManageTeachers } from "@/pages/ManageTeachers";

export const Route = createFileRoute("/_app/teachers")({
  head: () => ({
    meta: [
      { title: "Manage Teachers — Jamia-tul-Madinah Admin" },
      { name: "description", content: "Teaching staff directory, subjects, class assignments and QR ID cards." },
      { property: "og:title", content: "Manage Teachers — Jamia-tul-Madinah Admin" },
      { property: "og:description", content: "Staff records and QR identity cards for Jamia-tul-Madinah." },
    ],
  }),
  component: ManageTeachers,
});
