import { createFileRoute } from "@tanstack/react-router";
import { Login } from "@/pages/auth/Login";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Admin Login — School Admin Portal" },
      {
        name: "description",
        content:
          "Sign in to the School Admin Portal to manage students, teachers, classes, attendance, exams and fees.",
      },
      { property: "og:title", content: "Admin Login — School Admin Portal" },
      {
        property: "og:description",
        content: "School admin sign-in for the School Admin Portal.",
      },
    ],
  }),
  component: Login,
});
