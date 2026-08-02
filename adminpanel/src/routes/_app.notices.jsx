import { createFileRoute } from "@tanstack/react-router";
import { Notices } from "@/pages/Notices";
export const Route = createFileRoute("/_app/notices")({
  head: () => ({
    meta: [
      { title: "Notices — School Admin Portal" },
      { name: "description", content: "Create and manage school announcements." },
      { property: "og:title", content: "Notices — School Admin Portal" },
      {
        property: "og:description",
        content: "Announcements for the whole school or specific classes.",
      },
    ],
  }),
  component: Notices,
});
