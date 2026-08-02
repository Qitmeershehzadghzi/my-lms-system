import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { GraduationCap, Users, Presentation, Sparkles } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { INSTITUTE } from "@/utils/constants";
import { demoAccounts } from "@/utils/mockData";
import { cn } from "@/lib/utils";

const ROLE_META = {
  student: { icon: GraduationCap, tagline: "Your classes, homework and results" },
  teacher: { icon: Presentation, tagline: "Teach, assess and share materials" },
  parent: { icon: Users, tagline: "Follow your child's progress" },
};

/** Single login page with a role switcher (mock auth for the demo). */
export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState(demoAccounts.student.email);
  const [password, setPassword] = useState(demoAccounts.student.password);
  const [busy, setBusy] = useState(false);

  const switchRole = (r) => {
    setRole(r);
    setEmail(demoAccounts[r].email);
    setPassword(demoAccounts[r].password);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await signIn(email, password, role);
    setBusy(false);
    if (ok) {
      toast.success("Welcome back");
      const home = {
        student: "/student/dashboard",
        teacher: "/teacher/dashboard",
        parent: "/parent/dashboard",
      }[role];
      navigate({ to: home });
    } else toast.error("Invalid credentials");
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="relative hidden bg-pattern lg:flex lg:flex-col lg:justify-between lg:overflow-hidden">
        <div className="absolute inset-0 gradient-primary opacity-95" />
        <div className="relative z-10 p-10 text-primary-foreground">
          <Logo />
        </div>
        <div className="relative z-10 p-10 text-primary-foreground">
          <div className="mb-3 h-px w-16 bg-teal" />
          <h2 className="font-display text-4xl font-semibold leading-tight">
            One portal for the whole school community.
          </h2>
          <p className="mt-3 max-w-md text-sm opacity-90">
            {INSTITUTE.name} — a portal for students, teachers and parents covering attendance,
            timetables, homework, exam results, fees and notices.
          </p>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>

          <h1 className="font-display text-2xl font-semibold">Sign in to your portal</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose your role to continue.</p>

          <div className="mt-6 grid grid-cols-3 gap-2 rounded-xl bg-muted p-1">
            {Object.entries(ROLE_META).map(([r, meta]) => {
              const Icon = meta.icon;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => switchRole(r)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg py-2 text-sm font-medium capitalize transition-colors",
                    role === r ? "bg-card shadow text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {r}
                </button>
              );
            })}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm">
              <div className="mb-1 font-medium">Email</div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>
            <label className="block text-sm">
              <div className="mb-1 font-medium">Password</div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg gradient-primary py-2.5 text-sm font-semibold text-primary-foreground shadow hover:opacity-95 disabled:opacity-60"
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>

            <div className="rounded-lg border border-dashed border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <div className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
                <Sparkles className="h-3.5 w-3.5 text-teal" /> Demo account
              </div>
              <div className="flex items-center gap-1">
                <span>Role:</span>
                <span className="font-medium capitalize text-foreground">{role}</span>
              </div>
              <div>
                Email: <span className="font-mono">{demoAccounts[role].email}</span>
              </div>
              <div>
                Password: <span className="font-mono">{demoAccounts[role].password}</span>
              </div>
              <div className="mt-2 text-[11px]">{ROLE_META[role].tagline}</div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
