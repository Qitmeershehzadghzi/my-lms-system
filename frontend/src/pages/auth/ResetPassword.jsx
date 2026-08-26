import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ShieldCheck, LockKeyhole, Mail, Hash, Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { resetPassword } from "@/services/authApi";
import { homeForRole } from "@/utils/constants";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hydrate } = useAuth();

  const [email, setEmail] = useState(params.get("email") ?? "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!otp.trim()) {
      toast.error("Please enter the 6-digit reset code received on your email");
      return;
    }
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

    toast.success("Password reset successful — signing in...");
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

          <div className="glass-ring rounded-2xl p-8 shadow-xl border border-border bg-card/80 backdrop-blur-xl">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl gradient-brand text-white shadow-md shadow-primary/25">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">Reset password</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Enter the 6-digit code sent to your email and set your new password.
                </p>
              </div>
            </div>

            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background/50 px-3 py-2.5 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Reset Code (OTP)</label>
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
                    className="w-full rounded-xl border border-border bg-background/50 px-3 py-2.5 pl-9 text-sm font-bold tracking-widest text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">New Password</label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-border bg-background/50 px-3 py-2.5 pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">Confirm New Password</label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Re-type new password"
                    className="w-full rounded-xl border border-border bg-background/50 px-3 py-2.5 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="shine h-11 w-full rounded-xl gradient-brand text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                {busy ? "Resetting Password…" : "Reset Password & Sign In"}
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
