/** ProtectedRoute — redirects to login when there is no session, to the
 *  change-password flow when the backend requires a temporary-password change,
 *  and to the approval-pending screen for admins awaiting approval. */
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader } from "@/components/common/Loader";

export function ProtectedRoute({ children }) {
  const { isAuthenticated, ready, mustChangePassword, pending } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!ready) return;
    if (!isAuthenticated) navigate("/", { replace: true });
    else if (pending && location.pathname !== "/approval-pending")
      navigate("/approval-pending", { replace: true });
    else if (mustChangePassword && location.pathname !== "/change-password")
      navigate("/change-password", { replace: true });
  }, [ready, isAuthenticated, pending, mustChangePassword, navigate, location.pathname]);

  if (
    !ready ||
    !isAuthenticated ||
    (pending && location.pathname !== "/approval-pending") ||
    (mustChangePassword && location.pathname !== "/change-password")
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader label="Checking your session…" />
      </div>
    );
  }
  return <>{children}</>;
}
