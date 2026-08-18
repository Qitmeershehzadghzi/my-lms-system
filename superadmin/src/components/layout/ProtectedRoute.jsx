/** ProtectedRoute — redirects to login when there is no session, to the
 *  change-password flow when the backend requires a temporary-password change,
 *  to the approval-pending screen for admins awaiting approval, and to the
 *  school-creation flow for approved admins that have no school yet (they must
 *  never browse tenants — the backend denies all scoped data anyway). */
import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader } from "@/components/common/Loader";

export function ProtectedRoute({ children }) {
  const { isAuthenticated, ready, mustChangePassword, pending, admin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Approved admin whose account is not linked to a school yet.
  const isSchoolLessAdmin =
    !!admin && admin.role?.toLowerCase().replace(/\s+/g, "") === "admin" && !admin.schoolId;

  useEffect(() => {
    if (!ready) return;
    if (!isAuthenticated) navigate("/", { replace: true });
    else if (pending && location.pathname !== "/approval-pending")
      navigate("/approval-pending", { replace: true });
    else if (mustChangePassword && location.pathname !== "/change-password")
      navigate("/change-password", { replace: true });
    else if (isSchoolLessAdmin && location.pathname !== "/create-school")
      navigate("/create-school", { replace: true });
  }, [
    ready,
    isAuthenticated,
    pending,
    mustChangePassword,
    isSchoolLessAdmin,
    navigate,
    location.pathname,
  ]);

  if (
    !ready ||
    !isAuthenticated ||
    (pending && location.pathname !== "/approval-pending") ||
    (mustChangePassword && location.pathname !== "/change-password") ||
    (isSchoolLessAdmin && location.pathname !== "/create-school")
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader label="Checking your session…" />
      </div>
    );
  }
  return <>{children}</>;
}
