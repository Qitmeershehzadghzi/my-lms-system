import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/pages/Dashboard";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Jamia-tul-Madinah Admin" },
      {
        name: "description",
        content: "Institute-wide attendance statistics, weekly trends and recent activity.",
      },
      { property: "og:title", content: "Dashboard — Jamia-tul-Madinah Admin" },
      { property: "og:description", content: "Attendance KPIs and activity for Jamia-tul-Madinah." },
    ],
  }),
  component: Dashboard,
});
