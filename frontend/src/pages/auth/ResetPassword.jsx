import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ShieldCheck, LockKeyhole, Mail, Hash } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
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
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute right-4 top-4 z-30">
        <ThemeToggle />
      </div>
      <div className="aurora" />
      <div className="grain" />
      <div className="orb left-[-6rem] top-[-4rem] size-80 bg-primary/30 animate-float-slow" />
      <div className="orb bottom-[-8rem] right-[-6rem] size-80 bg-teal/25 animate-float" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-6 flex justify-center">
            <Logo />
          </div>

          <div className="glass-ring rounded-2xl p-8">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl gradient-brand text-white shadow-md shadow-primary/25">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">Reset password</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Enter the reset code from your email and choose a new password.
                </p>
              </div>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div>
                <label className="field-label">Email address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="field h-11 pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Reset code (OTP)</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="6-digit code"
                    className="field h-11 pl-9 tracking-widest"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">New password</label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="field h-11 pl-9"
                  />
                </div>
              </div>

              <div>
                <label className="field-label">Confirm new password</label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="field h-11 pl-9"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="shine h-11 w-full rounded-xl gradient-brand text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                {busy ? "Resetting…" : "Reset password"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              <Link to="/forgot-password" className="font-medium text-primary hover:underline">
                Resend the code
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
