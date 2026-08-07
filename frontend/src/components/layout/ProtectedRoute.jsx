import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { homeForRole } from "@/utils/constants";
import { Loader } from "@/components/common/Loader";

/**
 * Layout guard for authenticated route trees — redirects unauthenticated
 * users to /login, users with a temporary password to /change-password, and
 * wrong-role users to their own portal home.
 */
export function ProtectedRoute({ role, children }) {
  const { user, loading, mustChangePassword } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate("/login");
    else if (mustChangePassword && location.pathname !== "/change-password")
      navigate("/change-password", { replace: true });
    else if (user.role !== role) navigate(homeForRole(user.role));
  }, [user, loading, role, navigate, mustChangePassword, location.pathname]);

  if (
    loading ||
    !user ||
    (mustChangePassword && location.pathname !== "/change-password") ||
    user.role !== role
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pattern">
        <Loader />
      </div>
    );
  }
  return children;
}
