import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { resetPassword } from "@/services/authApi";
import { homeForRole } from "@/utils/constants";

/**
 * ResetPassword — verifies the reset OTP and sets a new password.
 * On success the backend returns fresh tokens + user, so the user is
 * automatically signed in and redirected to their portal home.
 */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hydrate } = useAuth();

  const [email, setEmail] = useState(params.get("email") ?? "");
  const [otp, setOtp] = useState(params.get("otp") ?? "");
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
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    const res = await resetPassword(email.trim(), otp.trim(), newPassword);
    setBusy(false);

    if (!res.success) {
      toast.error(res.message || "Could not reset password");
      return;
    }

    toast.success("Password reset — you are now signed in");
    hydrate();
    navigate(homeForRole(res.data?.user?.role), { replace: true });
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
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-semibold">Reset password</h1>
              <p className="text-xs text-muted-foreground">
                Enter the reset code sent to your email and choose a new password.
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm">
              <div className="mb-1 font-medium">Email address</div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>
            <label className="block text-sm">
              <div className="mb-1 font-medium">Reset code (OTP)</div>
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="6-digit code"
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
              {busy ? "Resetting..." : "Reset password"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            <Link to="/forgot-password" className="font-medium text-primary hover:underline">
              Resend the code
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
