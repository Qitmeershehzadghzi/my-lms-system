/**
 * Login — mock institute-admin sign in. Any credentials are accepted.
 * Redirects to /dashboard once a session exists.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Loader2, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/hooks/useAuth";
import { INSTITUTE } from "@/utils/constants";

export function Login() {
  const { login, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@jamiatulmadinah.edu");
  const [password, setPassword] = useState("admin123");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && isAuthenticated) navigate({ to: "/dashboard", replace: true });
  }, [ready, isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success("Welcome back", { description: "Signed in as Institute Admin" });
      navigate({ to: "/dashboard", replace: true });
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
            <p className="text-xs uppercase tracking-[0.3em] text-gold">{INSTITUTE.tagline}</p>
          </div>
        </div>
        <div className="max-w-md">
          <h2 className="font-display text-4xl font-semibold leading-tight">
            Attendance &amp; Learning Portal
          </h2>
          <p className="mt-3 text-sm text-primary-foreground/80">
            Manage classes, students, teachers, QR attendance and the learning library from one
            calm, focused dashboard.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/70">{INSTITUTE.address}</p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo className="size-10" />
            <div>
              <p className="font-display text-xl font-semibold">{INSTITUTE.name}</p>
              <p className="text-[10px] uppercase tracking-widest text-primary">{INSTITUTE.tagline}</p>
            </div>
          </div>

          <h1 className="font-display text-3xl font-semibold">Institute Admin Login</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Demo mode — any email and password will sign you in.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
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
        </div>
      </div>
    </div>
  );
}
