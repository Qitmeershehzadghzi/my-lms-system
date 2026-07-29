import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { GraduationCap, User } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { INSTITUTE } from "@/utils/constants";
import { demoAccounts } from "@/utils/mockData";
import { cn } from "@/lib/utils";

/** Single login page with role toggle (mock auth). */
export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [email, setEmail] = useState(demoAccounts.student.email);
  const [password, setPassword] = useState(demoAccounts.student.password);
  const [busy, setBusy] = useState(false);

  const switchRole = (r: "student" | "teacher") => {
    setRole(r);
    setEmail(demoAccounts[r].email);
    setPassword(demoAccounts[r].password);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await signIn(email, password, role);
    setBusy(false);
    if (ok) {
      toast.success("Welcome back");
      navigate({ to: role === "student" ? "/student/dashboard" : "/teacher/dashboard" });
    } else toast.error("Invalid credentials");
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: brand panel */}
      <div className="relative hidden bg-pattern lg:flex lg:flex-col lg:justify-between lg:overflow-hidden">
        <div className="absolute inset-0 gradient-primary opacity-95" />
        <div className="relative z-10 p-10 text-primary-foreground">
          <Logo />
        </div>
        <div className="relative z-10 p-10 text-primary-foreground">
          <div className="mb-3 h-px w-16 bg-gold" />
          <h2 className="font-display text-4xl font-semibold leading-tight">
            Seek knowledge from the cradle to the grave.
          </h2>
          <p className="mt-3 max-w-md text-sm opacity-90">
            {INSTITUTE.name} — a student & teacher portal for daily attendance, class content, and identity cards.
            Affiliated with {INSTITUTE.tagline}.
          </p>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden"><Logo /></div>

          <h1 className="font-display text-2xl font-semibold">Sign in to your portal</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose your role to continue.</p>

          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
            {(["student","teacher"] as const).map((r) => (
              <button key={r} onClick={() => switchRole(r)}
                className={cn("flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-medium capitalize transition-colors",
                  role === r ? "bg-card shadow text-primary" : "text-muted-foreground")}>
                {r === "student" ? <User className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
                {r}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm">
              <div className="mb-1 font-medium">Email</div>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5" />
            </label>
            <label className="block text-sm">
              <div className="mb-1 font-medium">Password</div>
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5" />
            </label>

            <button type="submit" disabled={busy}
              className="w-full rounded-lg gradient-primary py-2.5 text-sm font-semibold text-primary-foreground shadow hover:opacity-95 disabled:opacity-60">
              {busy ? "Signing in..." : "Sign in"}
            </button>

            <div className="rounded-lg border border-dashed border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <div className="mb-1 font-semibold text-foreground">Demo account</div>
              <div>Email: <span className="font-mono">{demoAccounts[role].email}</span></div>
              <div>Password: <span className="font-mono">{demoAccounts[role].password}</span></div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
