import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  GraduationCap,
  Users,
  Presentation,
  Hash,
  Eye,
  EyeOff,
  Sparkles,
  CalendarCheck,
  TrendingUp,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { INSTITUTE } from "@/utils/constants";
import { cn } from "@/lib/utils";

const ROLE_META = {
  student: { icon: GraduationCap, tagline: "Your classes, homework and results" },
  teacher: { icon: Presentation, tagline: "Teach, assess and share materials" },
  parent: { icon: Users, tagline: "Follow your child's progress" },
};

/** Mini live portal preview — sells the experience before sign-in. */
function ProductPreview() {
  const bars = [60, 82, 48, 92, 70, 88, 76, 95];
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
          { label: "Attendance", value: "96%", tone: "text-primary", ring: "bg-primary/10" },
          { label: "Homework", value: "8", tone: "text-teal", ring: "bg-teal/10" },
          { label: "Avg. score", value: "A-", tone: "text-violet", ring: "bg-violet/10" },
        ].map((s) => (
          <div key={s.label} className={cn("rounded-xl px-2.5 py-2", s.ring)}>
            <p className="text-[10px] font-medium text-muted-foreground">{s.label}</p>
            <p className={cn("font-display text-base font-bold", s.tone)}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* performance bars */}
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
          <CalendarCheck className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold">Next class</p>
          <p className="text-[10px] text-muted-foreground">Mathematics · 08:30 AM</p>
        </div>
        <TrendingUp className="size-4 text-teal" />
      </div>
    </div>
  );
}

/** Login page for existing student, teacher and parent accounts. */
export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [childGr, setChildGr] = useState("");
  const [busy, setBusy] = useState(false);

  const switchRole = (r) => {
    setRole(r);
    setPassword("");
    setChildGr("");
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await signIn(identifier.trim(), password, role);
    setBusy(false);

    // Show the backend's exact validation/error message.
    if (!res.success) {
      toast.error(res.message || "Invalid credentials");
      return;
    }

    const { user, mustChangePassword, pending } = res.data || {};

    if (pending) {
      toast.error("Account pending approval by the platform administrator");
      return;
    }
    if (mustChangePassword) {
      toast.info("Please set a new password before continuing");
      navigate("/change-password", { replace: true });
      return;
    }

    toast.success("Welcome back");

    // Parent with child GR → go directly to that child's page
    const actualRole = user?.role ?? role;
    if (actualRole === "parent" && childGr.trim()) {
      navigate(`/parent/child/${childGr.trim().toUpperCase()}`);
      return;
    }

    const home = {
      student: "/student/dashboard",
      teacher: "/teacher/dashboard",
      parent: "/parent/dashboard",
    }[actualRole];
    navigate(home);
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
        {/* Left brand panel */}
        <div className="relative hidden flex-col justify-between gap-10 overflow-hidden p-10 text-foreground lg:flex xl:p-14">
          <Logo compact />

          <div className="grid items-center gap-10 xl:grid-cols-2">
            <div className="max-w-md">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium backdrop-blur">
                <Sparkles className="size-3.5 text-teal" />
                One portal for the whole school community
              </span>
              <h2 className="font-display text-4xl font-bold leading-tight">
                Learn, teach &{" "}
                <span className="bg-gradient-to-r from-teal to-primary bg-clip-text text-transparent">
                  grow together
                </span>
              </h2>
              <p className="mt-4 text-sm text-muted-foreground">
                {INSTITUTE.name} — attendance, timetables, homework, exam results, fees and notices
                for students, teachers and parents.
              </p>

              <ul className="mt-8 space-y-3">
                {[
                  { icon: CalendarCheck, text: "Live attendance & timetables" },
                  { icon: GraduationCap, text: "Homework, results & merit at a glance" },
                  { icon: Users, text: "Parents stay connected every step" },
                ].map((f) => (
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

          <p className="text-xs text-muted-foreground">{INSTITUTE.name} · School Portal</p>
        </div>

        {/* Right form panel */}
        <div className="relative flex items-center justify-center p-6">
          <div className="w-full max-w-md animate-fade-up">
            <div className="mb-6 lg:hidden">
              <Logo compact />
            </div>

            <div className="glass-ring rounded-2xl p-8">
              <h1 className="font-display text-3xl font-bold tracking-tight">
                Sign in to your portal
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">Choose your role to continue.</p>

              <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-1.5 shadow-sm">
                {Object.entries(ROLE_META).map(([r, meta]) => {
                  const Icon = meta.icon;
                  const active = role === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => switchRole(r)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl py-2.5 text-sm font-medium transition-all duration-200",
                        active
                          ? "bg-primary-soft text-primary shadow-sm ring-1 ring-primary/20"
                          : "text-muted-foreground hover:bg-muted/70",
                      )}
                    >
                      <Icon className={cn("h-4.5 w-4.5", active && "text-primary")} />
                      <span className="capitalize">{r}</span>
                    </button>
                  );
                })}
              </div>

              <form onSubmit={submit} className="mt-6 space-y-4">
                <label className="block text-sm">
                  <div className="mb-1.5 font-medium">
                    {role === "parent" ? "Email address" : "Email or GR number"}
                  </div>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      role === "parent" ? "parent@email.com" : "you@school.edu or GR-01-0001"
                    }
                    className="h-9 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-sm transition-all duration-200 hover:border-primary/30 focus:border-ring/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
                  />
                </label>
                <label className="block text-sm">
                  <div className="mb-1.5 font-medium">Password</div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-9 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-sm transition-all duration-200 hover:border-primary/30 focus:border-ring/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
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
                </label>

                {/* Parent only: optional child GR lookup */}
                {role === "parent" && (
                  <div className="animate-fade-in rounded-xl border border-dashed border-primary/40 bg-primary-soft/30 p-4">
                    <label className="block text-sm">
                      <div className="mb-1.5 flex items-center gap-2 font-medium text-primary">
                        <Hash className="size-3.5" />
                        View a specific child (optional)
                      </div>
                      <input
                        type="text"
                        value={childGr}
                        onChange={(e) => setChildGr(e.target.value)}
                        placeholder="Enter child GR number e.g. STA-01-0001"
                        className="h-9 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-sm transition-all duration-200 hover:border-primary/30 focus:border-ring/50 focus:outline-none focus:ring-2 focus:ring-ring/40"
                      />
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Leave blank to go to your full parent dashboard.
                      </p>
                    </label>
                  </div>
                )}

                <div className="flex justify-end">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="shine h-11 w-full rounded-lg gradient-brand py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 hover:shadow-xl hover:shadow-primary/30 active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? "Signing in..." : "Sign in"}
                </button>
              </form>
            </div>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              Don't have an account?{" "}
              <Link to="/register" className="font-semibold text-teal hover:underline">
                Contact your school
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
