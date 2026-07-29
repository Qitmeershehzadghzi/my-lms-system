import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/pages/Settings";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Jamia-tul-Madinah Admin" },
      { name: "description", content: "Institute profile, admin users and branding for the attendance portal." },
      { property: "og:title", content: "Settings — Jamia-tul-Madinah Admin" },
      { property: "og:description", content: "Configure institute identity and admin access." },
    ],
  }),
  component: Settings,
});
