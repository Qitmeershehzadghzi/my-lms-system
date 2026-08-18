/** Login — real backend sign-in for the platform SUPER ADMIN only. */
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Eye,
  EyeOff,
  Globe2,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { INSTITUTE, ADMIN_ROLES } from "@/utils/constants";
import { cn } from "@/lib/utils";

const ROLE_HINTS = {
  "Super Admin": "Platform level · schools, approvals & all modules",
};

const FEATURES = [
  { icon: Building2, text: "Approve schools & admin signups instantly" },
  { icon: Globe2, text: "Cross-tenant oversight of every campus" },
  { icon: ShieldCheck, text: "Enterprise-grade access control" },
];

/** Mini live platform preview — sells the product before sign-in. */
function ProductPreview() {
  const bars = [50, 72, 44, 88, 66, 95, 78, 84];
  return (
    <div className="glass-ring relative rounded-2xl p-4 text-foreground shadow-float">
      {/* window chrome */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-rose/70" />
          <span className="size-2.5 rounded-full bg-amber/70" />
          <span className="size-2.5 rounded-full bg-teal/70" />
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
          <span className="size-1.5 animate-pulse rounded-full bg-teal" />
          Live preview
        </span>
      </div>

      {/* stat row */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Schools", value: "48", tone: "text-primary", ring: "bg-primary/10" },
          { label: "Students", value: "21k", tone: "text-teal", ring: "bg-teal/10" },
          { label: "Approvals", value: "12", tone: "text-violet", ring: "bg-violet/10" },
        ].map((s) => (
          <div key={s.label} className={cn("rounded-xl px-2.5 py-2", s.ring)}>
            <p className="text-[10px] font-medium text-muted-foreground">{s.label}</p>
            <p className={cn("font-display text-base font-bold", s.tone)}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* growth bars */}
      <div className="mt-3 flex h-20 items-end gap-1.5">
        {bars.map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-t-md bg-gradient-to-t from-primary/80 to-violet/80 transition-all duration-300 hover:from-teal hover:to-sky"
            style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }}
          />
        ))}
      </div>

      {/* mini list row */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-card/80 p-2">
        <span className="flex size-7 items-center justify-center rounded-full gradient-brand text-[10px] font-bold text-white">
          <Globe2 className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold">Platform uptime</p>
          <p className="text-[10px] text-muted-foreground">99.98% · all tenants healthy</p>
        </div>
        <TrendingUp className="size-4 text-teal" />
      </div>
    </div>
  );
}

export function Login() {
  const { login, isAuthenticated, ready } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("Super Admin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && isAuthenticated) navigate("/", { replace: true });
  }, [ready, isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await login(identifier.trim(), password, role);
      if (!res.success) {
        toast.error(res.message || "Invalid credentials");
        return;
      }
      const { mustChangePassword, pending } = res.data || {};
      if (pending) {
        toast.info("Account pending approval by the platform administrator");
        navigate("/approval-pending", { replace: true });
        return;
      }
      if (mustChangePassword) {
        toast.info("Please set a new password before continuing");
        navigate("/change-password", { replace: true });
        return;
      }
      toast.success("Welcome back", { description: `Signed in as ${role}` });
      navigate("/dashboard", { replace: true });
    } catch {
      toast.error("Could not sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Theme toggle — top-right, works on every screen size */}
      <div className="absolute right-4 top-4 z-30">
        <ThemeToggle />
      </div>

      {/* Cinematic animated backdrop */}
      <div className="aurora" />
      <div className="grain" />
      <div className="orb left-[-8rem] top-[-4rem] size-96 bg-primary/30 animate-float-slow" />
      <div className="orb right-[-6rem] top-1/3 size-[28rem] bg-violet/30 animate-float" />
      <div className="orb bottom-[-8rem] left-1/3 size-[26rem] bg-teal/20 animate-float-slow" />

      <div className="relative z-10 grid min-h-screen lg:grid-cols-2">
        {/* Brand panel */}
        <div className="relative hidden flex-col justify-between gap-10 overflow-hidden p-10 text-foreground lg:flex xl:p-14">
          <div className="flex items-center gap-3">
            <Logo className="size-12 drop-shadow-lg" />
            <div>
              <p className="font-display text-2xl font-bold">{INSTITUTE.name}</p>
              <p className="text-xs uppercase tracking-[0.3em] text-teal">{INSTITUTE.tagline}</p>
            </div>
          </div>

          <div className="grid items-center gap-10 xl:grid-cols-2">
            <div className="max-w-md">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium backdrop-blur">
                <Sparkles className="size-3.5 text-teal" />
                Platform command center
              </span>
              <h2 className="font-display text-4xl font-bold leading-tight">
                Every school,{" "}
                <span className="bg-gradient-to-r from-teal to-primary bg-clip-text text-transparent">
                  one command center
                </span>
              </h2>
              <p className="mt-4 text-sm text-muted-foreground">
                Approvals, campuses, requests and cross-tenant oversight — manage your entire
                platform ecosystem from a single, focused dashboard.
              </p>

              <ul className="mt-8 space-y-3">
                {FEATURES.map((f) => (
                  <li key={f.text} className="flex items-center gap-3 text-sm text-foreground/90">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card/60 backdrop-blur">
                      <f.icon className="size-4 text-teal" />
                    </span>
                    {f.text}
                  </li>
                ))}
              </ul>
            </div>

            <div className="hidden xl:block">
              <ProductPreview />
            </div>
          </div>

          {/* trust row */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-card/60 px-4 py-3 backdrop-blur">
              <span className="flex size-10 items-center justify-center rounded-xl gradient-brand text-white shadow-lg">
                <Globe2 className="size-5" />
              </span>
              <div>
                <p className="text-xs font-semibold">Platform-wide visibility</p>
                <p className="text-[11px] text-muted-foreground">
                  Every tenant, every module, live
                </p>
              </div>
            </div>
            <p className="hidden text-xs text-muted-foreground md:block">{INSTITUTE.address}</p>
          </div>
        </div>

        {/* Form panel */}
        <div className="relative flex items-center justify-center px-6 py-16">
          <div className="w-full max-w-md animate-fade-up">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <Logo className="size-10" />
              <div>
                <p className="font-display text-xl font-bold text-foreground">{INSTITUTE.name}</p>
                <p className="text-[10px] uppercase tracking-widest text-teal">
                  {INSTITUTE.tagline}
                </p>
              </div>
            </div>

            <div className="glass-ring rounded-2xl p-8">
              <h1 className="font-display text-3xl font-bold tracking-tight">
                Platform Admin Login
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Sign in with your platform super admin account.
              </p>

              {/* Role selector */}
              <div className="mt-6 grid gap-2">
                {ADMIN_ROLES.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200",
                      role === r
                        ? "border-primary/50 bg-primary-soft/60 ring-2 ring-primary/15 shadow-sm"
                        : "border-border bg-card hover:border-primary/40 hover:bg-accent/40 hover:shadow-sm",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-lg transition-all duration-200",
                        role === r
                          ? "gradient-brand text-white shadow-md shadow-primary/25"
                          : "bg-muted text-muted-foreground group-hover:bg-primary-soft group-hover:text-primary",
                      )}
                    >
                      <ShieldCheck className="size-4.5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{r}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {ROLE_HINTS[r]}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="identifier">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="identifier"
                      type="text"
                      required
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      className="bg-card pl-9"
                      placeholder="admin@platform.io"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <LockKeyhole className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-card pl-9 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  className="shine h-11 w-full text-sm font-semibold shadow-lg shadow-primary/25"
                  disabled={submitting}
                >
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
                  Sign in to dashboard
                </Button>
              </form>
            </div>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              Need access?{" "}
              <Link to="/register" className="font-semibold text-teal hover:underline">
                Request platform access
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
