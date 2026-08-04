/**
 * Login — mock school-admin sign in with a demo role switcher.
 * Any credentials are accepted; the selected role shapes the session.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/hooks/useAuth";
import { INSTITUTE, ADMIN_ROLES } from "@/utils/constants";
import { cn } from "@/lib/utils";
const ROLE_HINTS = {
  "Super Admin": "Full access · settings, schools & all modules",
  Admin: "Day-to-day operations · admissions, fees, content",
  Principal: "Oversight · reports, staff & approvals",
};
const ROLE_EMAILS = {
  "Super Admin": "superadmin@school.edu",
  Admin: "admin@school.edu",
  Principal: "principal@school.edu",
};
export function Login() {
  const { login, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("Super Admin");
  const [email, setEmail] = useState(ROLE_EMAILS["Super Admin"]);
  const [password, setPassword] = useState("admin123");
  const [submitting, setSubmitting] = useState(false);
  useEffect(() => {
    if (ready && isAuthenticated) navigate("/dashboard", { replace: true });
  }, [ready, isAuthenticated, navigate]);
  const pickRole = (r) => {
    setRole(r);
    setEmail(ROLE_EMAILS[r]);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password, role);
      toast.success("Welcome back", { description: `Signed in as ${role}` });
      navigate("/dashboard", { replace: true });
    } catch {
      toast.error("Could not sign in");
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="pattern-geo relative hidden flex-col justify-between bg-primary-dark p-10 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <Logo className="size-12" />
          <div>
            <p className="font-display text-2xl font-semibold">{INSTITUTE.name}</p>
            <p className="text-xs uppercase tracking-[0.3em] text-teal">{INSTITUTE.tagline}</p>
          </div>
        </div>
        <div className="max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-tight">School Admin Panel</h2>
          <p className="mt-3 text-sm text-primary-foreground/80">
            Run admissions, attendance, exams, fees and notices from one calm, data-focused
            dashboard — built for administrators and principals.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/70">{INSTITUTE.address}</p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo className="size-10" />
            <div>
              <p className="font-display text-xl font-semibold">{INSTITUTE.name}</p>
              <p className="text-[10px] uppercase tracking-widest text-primary">
                {INSTITUTE.tagline}
              </p>
            </div>
          </div>

          <h1 className="font-display text-3xl font-semibold">Admin Login</h1>
          <p className="mt-1 text-sm text-muted-foreground">Use your school administrator account to continue.</p>

          {/* Role selector */}
          <div className="mt-6 grid gap-2">
            {ADMIN_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => pickRole(r)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                  role === r
                    ? "border-primary bg-primary-soft/60 ring-1 ring-primary"
                    : "border-border bg-card hover:border-primary/40 hover:bg-accent/40",
                )}
              >
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    role === r
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <ShieldCheck className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{r}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {ROLE_HINTS[r]}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
              Sign in to dashboard
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted-foreground">New school? <Link to="/register-school" className="font-medium text-primary hover:underline">Create your workspace</Link></p>
        </div>
      </div>
    </div>
  );
}
