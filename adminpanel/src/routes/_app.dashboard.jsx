import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/pages/Dashboard";
export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — School Admin Portal" },
      {
        name: "description",
        content: "School-wide attendance statistics, weekly trends and recent activity.",
      },
      { property: "og:title", content: "Dashboard — School Admin Portal" },
      { property: "og:description", content: "Attendance KPIs and activity for the school." },
    ],
  }),
  component: Dashboard,
});
