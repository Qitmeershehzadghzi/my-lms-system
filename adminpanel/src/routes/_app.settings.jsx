import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "@/pages/Settings";
export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — School Admin Portal" },
      { name: "description", content: "School profile, academic year, roles and branding." },
      { property: "og:title", content: "Settings — School Admin Portal" },
      {
        property: "og:description",
        content: "School identity, academic calendar and admin users.",
      },
    ],
  }),
  component: Settings,
});
