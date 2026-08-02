import { createFileRoute } from "@tanstack/react-router";
import { MeritList } from "@/pages/MeritList";
export const Route = createFileRoute("/_app/merit")({
  head: () => ({
    meta: [
      { title: "Merit List — School Admin Portal" },
      { name: "description", content: "Auto-ranked student leaderboard per class and exam." },
      { property: "og:title", content: "Merit List — School Admin Portal" },
      { property: "og:description", content: "Ranked students with averages and GPA." },
    ],
  }),
  component: MeritList,
});
