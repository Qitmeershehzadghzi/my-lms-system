import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { KeyRound } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { forgotPassword } from "@/services/authApi";

/**
 * ForgotPassword — requests a one-time reset OTP from the backend.
 * The backend returns a generic message (anti-enumeration) and, in
 * non-production, a devOtp that is surfaced here for easy testing.
 */
export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await forgotPassword(email.trim());
    setBusy(false);

    if (!res.success) {
      toast.error(res.message || "Could not request a reset");
      return;
    }

    const devOtp = res.data?.devOtp;
    toast.success(res.message || "Reset OTP sent");
    navigate(`/reset-password?email=${encodeURIComponent(email.trim())}${devOtp ? `&otp=${devOtp}` : ""}`);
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
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-semibold">Forgot password</h1>
              <p className="text-xs text-muted-foreground">
                Enter your account email and we will send a one-time reset code.
              </p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm">
              <div className="mb-1 font-medium">Email address</div>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg gradient-primary py-2.5 text-sm font-semibold text-primary-foreground shadow hover:opacity-95 disabled:opacity-60"
            >
              {busy ? "Sending..." : "Send reset code"}
            </button>
          </form>

          <p className="mt-4 text-center text-sm text-muted-foreground">
            Remembered it?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
