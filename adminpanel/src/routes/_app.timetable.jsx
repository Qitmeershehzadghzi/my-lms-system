import { createFileRoute } from "@tanstack/react-router";
import { Timetable } from "@/pages/Timetable";
export const Route = createFileRoute("/_app/timetable")({
  head: () => ({
    meta: [
      { title: "Timetable — School Admin Portal" },
      { name: "description", content: "Build and edit the weekly class timetable." },
      { property: "og:title", content: "Timetable — School Admin Portal" },
      {
        property: "og:description",
        content: "Weekly schedule per class with subject and teacher slots.",
      },
    ],
  }),
  component: Timetable,
});
