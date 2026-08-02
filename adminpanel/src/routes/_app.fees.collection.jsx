import { createFileRoute } from "@tanstack/react-router";
import { FeeCollection } from "@/pages/FeeCollection";
export const Route = createFileRoute("/_app/fees/collection")({
  head: () => ({
    meta: [
      { title: "Fee Collection — School Admin Portal" },
      { name: "description", content: "Record payments and inspect payment history." },
      { property: "og:title", content: "Fee Collection — School Admin Portal" },
      { property: "og:description", content: "Record payments and generate challans per student." },
    ],
  }),
  component: FeeCollection,
});
