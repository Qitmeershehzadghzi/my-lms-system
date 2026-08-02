import { createFileRoute } from "@tanstack/react-router";
import { ManageClasses } from "@/pages/ManageClasses";
export const Route = createFileRoute("/_app/classes")({
  head: () => ({
    meta: [
      { title: "Manage Classes — Jamia-tul-Madinah Admin" },
      {
        name: "description",
        content: "Create, edit and review class sections, teachers and rosters.",
      },
      { property: "og:title", content: "Manage Classes — Jamia-tul-Madinah Admin" },
      {
        property: "og:description",
        content: "Class sections, assigned teachers and student rosters.",
      },
    ],
  }),
  component: ManageClasses,
});
