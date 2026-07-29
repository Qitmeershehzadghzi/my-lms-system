import { createFileRoute } from "@tanstack/react-router";
import { Login } from "@/pages/auth/Login";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Admin Login — Jamia-tul-Madinah Portal" },
      {
        name: "description",
        content:
          "Sign in to the Jamia-tul-Madinah Attendance & Learning Portal admin panel to manage classes, students and QR attendance.",
      },
      { property: "og:title", content: "Admin Login — Jamia-tul-Madinah Portal" },
      {
        property: "og:description",
        content: "Institute admin sign-in for the Jamia-tul-Madinah Attendance & Learning Portal.",
      },
    ],
  }),
  component: Login,
});
