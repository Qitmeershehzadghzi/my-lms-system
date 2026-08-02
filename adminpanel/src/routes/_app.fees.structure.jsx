import { createFileRoute } from "@tanstack/react-router";
import { FeeStructure } from "@/pages/FeeStructure";
export const Route = createFileRoute("/_app/fees/structure")({
  head: () => ({
    meta: [
      { title: "Fee Structure — School Admin Portal" },
      { name: "description", content: "Set and edit tuition amounts per class and term." },
      { property: "og:title", content: "Fee Structure — School Admin Portal" },
      {
        property: "og:description",
        content: "Annual tuition amounts per class for each billing term.",
      },
    ],
  }),
  component: FeeStructure,
});
