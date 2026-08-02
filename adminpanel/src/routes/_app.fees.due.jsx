import { createFileRoute } from "@tanstack/react-router";
import { DueReports } from "@/pages/DueReports";
export const Route = createFileRoute("/_app/fees/due")({
  head: () => ({
    meta: [
      { title: "Due Reports — School Admin Portal" },
      { name: "description", content: "Defaulter list with filters and export." },
      { property: "og:title", content: "Due Reports — School Admin Portal" },
      {
        property: "og:description",
        content: "Students with outstanding balances by class and term.",
      },
    ],
  }),
  component: DueReports,
});
