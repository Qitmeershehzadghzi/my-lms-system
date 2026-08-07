import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { GraduationCap, Users, Presentation, Hash } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/context/AuthContext";
import { INSTITUTE } from "@/utils/constants";
import { cn } from "@/lib/utils";

const ROLE_META = {
  student: { icon: GraduationCap, tagline: "Your classes, homework and results" },
  teacher: { icon: Presentation, tagline: "Teach, assess and share materials" },
  parent: { icon: Users, tagline: "Follow your child's progress" },
};

/** Login page for existing student, teacher and parent accounts. */
export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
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
              <div className="mb-1 font-medium">
                {role === "parent" ? "Email address" : "Email or GR number"}
              </div>
              <input
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={role === "parent" ? "parent@email.com" : "you@school.edu or GR-01-0001"}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>
            <label className="block text-sm">
              <div className="mb-1 font-medium">Password</div>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2.5"
              />
            </label>

            {/* Parent only: optional child GR lookup */}
            {role === "parent" && (
              <div className="rounded-xl border border-dashed border-primary/40 bg-primary-soft/20 p-4">
                <label className="block text-sm">
                  <div className="mb-1 flex items-center gap-2 font-medium text-primary">
                    <Hash className="size-3.5" />
                    View a specific child (optional)
                  </div>
                  <input
                    type="text"
                    value={childGr}
                    onChange={(e) => setChildGr(e.target.value)}
                    placeholder="Enter child GR number e.g. STA-01-0001"
                    className="w-full rounded-lg border border-input bg-card px-3 py-2.5 text-sm"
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
              className="w-full rounded-lg gradient-primary py-2.5 text-sm font-semibold text-primary-foreground shadow hover:opacity-95 disabled:opacity-60"
            >
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
