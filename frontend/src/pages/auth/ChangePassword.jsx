import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { LockKeyhole } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { homeForRole } from "@/utils/constants";

/**
 * ChangePassword — used when the backend returns mustChangePassword (temporary
 * credentials) or any time the user chooses to rotate their password.
 */
export default function ChangePassword() {
  const { changePassword, user } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirm) {
      toast.error("New passwords do not match");
      return;
    }
    setBusy(true);
    const res = await changePassword(currentPassword, newPassword);
    setBusy(false);

    if (!res.success) {
      toast.error(res.message || "Could not change password");
      return;
    }

    toast.success("Password changed");
    navigate(homeForRole(user?.role), { replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-pattern px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <LockKeyhole className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-semibold">Change your password</h1>
              <p className="text-xs text-muted-foreground">
                {user?.mustChangePassword
                  ? "You are using temporary credentials — set a new password to continue."
                  : "Choose a new password for your account."}
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm">
              <div className="mb-1 font-medium">Current password</div>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>
            <label className="block text-sm">
              <div className="mb-1 font-medium">New password</div>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>
            <label className="block text-sm">
              <div className="mb-1 font-medium">Confirm new password</div>
              <input
                type="password"
                required
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg gradient-primary py-2.5 text-sm font-semibold text-primary-foreground shadow hover:opacity-95 disabled:opacity-60"
            >
              {busy ? "Saving..." : "Update password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
