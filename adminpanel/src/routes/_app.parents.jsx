import { createFileRoute } from "@tanstack/react-router";
import { ManageParents } from "@/pages/ManageParents";
export const Route = createFileRoute("/_app/parents")({
  head: () => ({
    meta: [
      { title: "Manage Parents — School Admin Portal" },
      { name: "description", content: "Guardian records linked to their enrolled children." },
      { property: "og:title", content: "Manage Parents — School Admin Portal" },
      {
        property: "og:description",
        content: "Parent directory with child links and contact details.",
      },
    ],
  }),
  component: ManageParents,
});
