import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/context/AuthContext";
import { homeForRole } from "@/utils/constants";
import { Loader } from "@/components/common/Loader";

/**
 * Layout guard for authenticated route trees — redirects unauthenticated
 * users to /login and wrong-role users to their own portal home.
 */
export function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/login" });
    else if (user.role !== role) navigate({ to: homeForRole(user.role) });
  }, [user, loading, role, navigate]);

  if (loading || !user || user.role !== role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pattern">
        <Loader />
      </div>
    );
  }
  return children;
}
