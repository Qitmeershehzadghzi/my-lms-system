import { createFileRoute } from "@tanstack/react-router";
import { ResultsOverview } from "@/pages/ResultsOverview";
export const Route = createFileRoute("/_app/results")({
  head: () => ({
    meta: [
      { title: "Results Overview — School Admin Portal" },
      { name: "description", content: "Review marks entered by teachers and publish results." },
      { property: "og:title", content: "Results Overview — School Admin Portal" },
      {
        property: "og:description",
        content: "Exam results overview with edit and publish controls.",
      },
    ],
  }),
  component: ResultsOverview,
});
