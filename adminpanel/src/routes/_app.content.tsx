import { createFileRoute } from "@tanstack/react-router";
import { ManageContent } from "@/pages/ManageContent";

export const Route = createFileRoute("/_app/content")({
  head: () => ({
    meta: [
      { title: "Manage Content — Jamia-tul-Madinah Admin" },
      { name: "description", content: "Approve, edit and organise notes, papers, books and audio lessons." },
      { property: "og:title", content: "Manage Content — Jamia-tul-Madinah Admin" },
      { property: "og:description", content: "Learning library management for Jamia-tul-Madinah classes." },
    ],
  }),
  component: ManageContent,
});
