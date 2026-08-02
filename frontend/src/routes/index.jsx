import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { homeForRole } from "@/utils/constants";
import { Loader } from "@/components/common/Loader";

export const Route = createFileRoute("/")({ component: Index });

/** Root route — redirects to the signed-in user's portal home. */
function Index() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    navigate({ to: user ? homeForRole(user.role) : "/login" });
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-pattern">
      <Loader />
    </div>
  );
}
