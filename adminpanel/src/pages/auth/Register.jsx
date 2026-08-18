/** Register — School Admin self-signup wired to the real backend flow:
 *  POST /auth/register (pending + OTP) → POST /auth/verify-otp → login.
 *  After verification the account stays "pending" until a Super Admin
 *  approves it — the ApprovalPending screen explains that next step. */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Building2, MailCheck, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/common/Logo";
import { authApi } from "@/services/authApi";

export function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState("details");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [otp, setOtp] = useState("");
  const [email, setEmail] = useState("");
  const [devOtp, setDevOtp] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  /** Step 1 → submit registration, backend emails the OTP. */
  const submitDetails = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    const res = await authApi.register(form.name.trim(), form.email.trim(), form.password);
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not submit registration");
      return;
    }
    setEmail(form.email.trim());
    // In development the OTP is returned so the flow is testable without SMTP.
    setDevOtp(res.data?.devOtp ?? "");
    toast.success("Registration submitted — check your email for the OTP");
    setStep("otp");
  };

  /** Step 2 → verify the emailed OTP, then the account waits for approval. */
  const submitOtp = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await authApi.verifyOtp(email, otp.trim());
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Invalid OTP");
      return;
    }
    toast.success("Email verified — your registration now awaits approval");
    navigate("/login", { replace: true });
  };

  const resend = async () => {
    setBusy(true);
    const res = await authApi.resendOtp(email);
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not resend OTP");
      return;
    }
    if (res.data?.devOtp) setDevOtp(res.data.devOtp);
    toast.success("A new OTP has been sent");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo className="size-12" />
        </div>

        <div className="rounded-2xl border bg-card p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-semibold">
                {step === "details" ? "Register your school account" : "Verify your email"}
              </h1>
              <p className="text-xs text-muted-foreground">
                {step === "details"
                  ? "Accounts are approved by a platform Super Admin."
                  : "Enter the 6-digit code we emailed you."}
              </p>
            </div>
          </div>

          {step === "details" && (
            <form onSubmit={submitDetails} className="space-y-4">
              <div className="space-y-2">
                <Label>Full name</Label>
                <Input
                  value={form.name}
                  onChange={set("name")}
                  required
                  placeholder="e.g. Ali Khan"
                />
              </div>
              <div className="space-y-2">
                <Label>Email address</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  required
                  autoComplete="email"
                  placeholder="you@school.edu"
                />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={set("password")}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                />
              </div>
              <div className="space-y-2">
                <Label>Confirm password</Label>
                <Input
                  type="password"
                  value={form.confirm}
                  onChange={set("confirm")}
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? (
                  "Submitting..."
                ) : (
                  <>
                    <Building2 className="size-4" /> Register
                  </>
                )}
              </Button>
            </form>
          )}

          {step === "otp" && (
            <form onSubmit={submitOtp} className="space-y-4">
              <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
                Code sent to <span className="font-medium text-foreground">{email}</span>. It
                expires in 10 minutes.
              </div>
              <div className="space-y-2">
                <Label>6-digit verification code</Label>
                <Input
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  placeholder="••••••"
                  className="text-center font-mono text-lg tracking-[0.5em]"
                  autoFocus
                />
              </div>
              {devOtp && (
                <div className="rounded-lg border border-dashed border-primary/40 bg-primary-soft/40 p-3 text-xs text-primary">
                  <span className="font-semibold">Dev mode:</span> no SMTP configured — use code{" "}
                  <span className="font-mono text-sm font-bold">{devOtp}</span>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={busy || otp.length !== 6}>
                {busy ? (
                  "Verifying..."
                ) : (
                  <>
                    <MailCheck className="size-4" /> Verify &amp; continue
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                disabled={busy}
                onClick={() => void resend()}
              >
                <RefreshCw className="size-4" /> Resend code
              </Button>
              <button
                type="button"
                onClick={() => setStep("details")}
                className="mx-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-3" /> Back to details
              </button>
            </form>
          )}

          <p className="mt-5 text-center text-sm text-muted-foreground">
            Already registered?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
