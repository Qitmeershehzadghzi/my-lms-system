import { createFileRoute } from "@tanstack/react-router";
import { ManageTeachers } from "@/pages/ManageTeachers";
export const Route = createFileRoute("/_app/teachers")({
  head: () => ({
    meta: [
      { title: "Manage Teachers — School Admin Portal" },
      { name: "description", content: "Staff records and QR identity cards." },
      { property: "og:title", content: "Manage Teachers — School Admin Portal" },
      {
        property: "og:description",
        content: "Teacher records, subject assignments and QR identity cards.",
      },
    ],
  }),
  component: ManageTeachers,
});
