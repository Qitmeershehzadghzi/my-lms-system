import { createFileRoute } from "@tanstack/react-router";
import Login from "@/pages/auth/Login";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in · Jamia-tul-Madinah" }] }),
  component: Login,
});
