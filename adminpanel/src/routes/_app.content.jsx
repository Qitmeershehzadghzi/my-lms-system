import { createFileRoute } from "@tanstack/react-router";
import { ManageContent } from "@/pages/ManageContent";
export const Route = createFileRoute("/_app/content")({
  head: () => ({
    meta: [
      { title: "Manage Content — School Admin Portal" },
      { name: "description", content: "Approve and manage class notes, papers and books." },
      { property: "og:title", content: "Manage Content — School Admin Portal" },
      { property: "og:description", content: "Learning library with approval workflow." },
    ],
  }),
  component: ManageContent,
});
