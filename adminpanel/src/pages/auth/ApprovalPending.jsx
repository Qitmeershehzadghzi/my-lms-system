/** ApprovalPending — shown to a school admin whose registration is still
 *  pending. The backend allows the login but blocks every other API until the
 *  Super Admin approves. This screen polls /auth/me and auto-continues the
 *  moment the account is approved. */
import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Clock3, LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/hooks/useAuth";
import { authApi } from "@/services/authApi";

export function ApprovalPending() {
  const { admin, logout, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (ready && isAuthenticated && admin?.approvalStatus === "pending") {
      void checkStatus();
    }
  }, [ready, isAuthenticated]);

  // Not signed in → login; not pending anymore → continue to the panel.
  if (ready && !isAuthenticated) return <Navigate to="/login" replace />;
  if (ready && isAuthenticated && admin?.approvalStatus !== "pending") {
    return <Navigate to="/" replace />;
  }

  /** Re-reads the account state; when approved, continues to the panel. */
  const checkStatus = async () => {
    setChecking(true);
    const res = await authApi.getMe().catch(() => null);
    setChecking(false);
    if (res && res.success && res.data?.approvalStatus === "approved") {
      toast.success("Your account has been approved — welcome!");
      authApi.persistUser(res.data);
      window.location.href = "/";
      return;
    }
    if (!res || !res.success) {
      // Account no longer exists in DB or session invalid — clear stale local session
      await logout();
      toast.error("Session expired or registration not found. Please sign in or register again.");
      navigate("/login", { replace: true });
      return;
    }
    toast.info("Still pending — check again in a bit");
  };

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo className="size-12" />
        </div>
        <div className="rounded-2xl border bg-card p-8 text-center shadow-sm">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-warning/15 text-warning">
            <Clock3 className="size-7" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold">Approval pending</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Welcome{admin?.name ? `, ${admin.name.split(" ")[0]}` : ""}! Your registration has been
            submitted and is waiting for a platform Super Admin to approve it. This usually takes a
            short while.
          </p>

          <div className="mt-5 rounded-lg bg-muted/60 p-3 text-left text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Account email</span>
              <span className="font-medium text-foreground">{admin?.email}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Status</span>
              <span className="font-medium text-warning">Pending approval</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Access</span>
              <span>Blocked until approved</span>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={() => void checkStatus()} disabled={checking}>
              {checking ? (
                <RefreshCw className="size-4 animate-spin" />
              ) : (
                <RefreshCw className="size-4" />
              )}
              {checking ? "Checking..." : "Check approval status"}
            </Button>
            <Button variant="ghost" onClick={() => void signOut()}>
              <LogOut className="size-4" /> Sign out
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
