import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { KeyRound, Mail } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { forgotPassword } from "@/services/authApi";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your registered email address");
      return;
    }
    setBusy(true);
    const res = await forgotPassword(email.trim());
    setBusy(false);

    if (!res.success) {
      toast.error(res.message || "Could not request a reset");
      return;
    }

    toast.success(res.message || "Reset OTP sent to your email");
    navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute right-4 top-4 z-30">
        <ThemeToggle />
      </div>
      <div className="aurora" />
      <div className="grain" />
      <div className="orb left-[-6rem] top-[-4rem] size-80 bg-primary/30 animate-float-slow" />
      <div className="orb bottom-[-8rem] right-[-6rem] size-80 bg-violet/30 animate-float" />

      <div className="relative z-10 flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-6 flex justify-center">
            <Logo />
          </div>

          <div className="glass-ring rounded-2xl p-8 shadow-xl border border-border bg-card/80 backdrop-blur-xl">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-xl gradient-brand text-white shadow-md shadow-primary/25">
                <KeyRound className="size-5" />
              </span>
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight">Forgot password</h1>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Enter your registered email and we'll send a 6-digit reset code.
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
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="parent@school.edu"
                    className="w-full rounded-xl border border-border bg-background/50 px-3 py-2.5 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="shine h-11 w-full rounded-xl gradient-brand text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                {busy ? "Sending Code…" : "Send Reset Code"}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
              Remembered it?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Back to sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
