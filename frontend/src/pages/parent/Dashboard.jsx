import { Link } from "react-router-dom";
import {
  CalendarCheck,
  GraduationCap,
  Users,
  ArrowRight,
  Wallet,
  Megaphone,
  MessageSquare,
  HeartHandshake,
} from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";
import { ChildSwitcher } from "@/components/parent/ChildSwitcher";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { useParentChild } from "@/hooks/useParentChild";
import { getDashboard } from "@/services/dashboardApi";
import { cn } from "@/lib/utils";

/** Quick-access tiles — pure navigation, no new data. */
const QUICK_LINKS = [
  {
    to: "/parent/child-attendance",
    label: "Attendance",
    desc: "Daily record",
    icon: CalendarCheck,
    tone: "from-success to-teal",
  },
  {
    to: "/parent/child-results",
    label: "Results",
    desc: "Grades & exams",
    icon: GraduationCap,
    tone: "from-amber to-rose",
  },
  {
    to: "/parent/fee-status",
    label: "Fee Status",
    desc: "Payments & dues",
    icon: Wallet,
    tone: "from-primary to-violet",
  },
  {
    to: "/parent/notices",
    label: "Notices",
    desc: "School updates",
    icon: Megaphone,
    tone: "from-violet to-primary",
  },
  {
    to: "/parent/messages",
    label: "Messages",
    desc: "Talk to teachers",
    icon: MessageSquare,
    tone: "from-teal to-sky",
  },
];

/**
 * Parent dashboard — consumes the backend /api/dashboard response.
 * The child list comes from the API (and the ChildSwitcher uses the real
 * /parents/:id/children endpoint). Modules not yet on the backend are shown
 * as pending implementation.
 */
export default function ParentDashboard() {
  const { user } = useAuth();
  const { children, child, setChildId, loading: childrenLoading } = useParentChild();
  const { data, loading } = useFetch(() => getDashboard(), []);

  if (childrenLoading || loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const counts = data?.counts ?? {};
  const modules = data?.modules ?? {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name?.split(" ")[0]}`}
        subtitle={
          child
            ? `Here's how ${child.name.split(" ")[0]} is doing.`
            : "Select a child to get started"
        }
      />

      <ChildSwitcher children={children} childId={child?.id} setChildId={setChildId} />

      {child && (
        <>
          <Card className="relative overflow-hidden gradient-brand-animated animate-gradient-x p-6 text-white shadow-float">
            <div className="aurora opacity-70" />
            <div className="grain opacity-50" />
            <div className="orb right-[-3rem] top-[-3rem] size-52 bg-white/15 animate-float-slow" />
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/80">
                  <HeartHandshake className="size-3.5 text-teal" /> Student overview
                </div>
                <h1 className="mt-1 font-display text-2xl font-semibold md:text-3xl">
                  {child.name}
                </h1>
                <div className="mt-1 text-sm text-white/85">
                  {child.grNumber ? `GR ${child.grNumber}` : "GR not assigned yet"}
                </div>
              </div>
              <Link
                to="/parent/child-attendance"
                className="shine inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-primary shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                <CalendarCheck className="size-4" /> View attendance
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard
              label="Linked children"
              value={counts.children ?? children.length}
              hint="On your account"
              accent="primary"
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Selected child"
              value={child.name.split(" ")[0]}
              hint={child.grNumber || "GR pending"}
              accent="teal"
              icon={<GraduationCap className="h-5 w-5" />}
            />
            <StatCard
              label="Attendance"
              value="—"
              hint="Pending module"
              accent="warning"
              icon={<CalendarCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Account"
              value="Active"
              hint={user?.email}
              accent="success"
              icon={<Users className="h-5 w-5" />}
            />
          </div>

          {/* Quick access — navigation tiles */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {QUICK_LINKS.map((q) => (
              <Link
                key={q.to}
                to={q.to}
                className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift"
              >
                <span
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-300 group-hover:scale-105",
                    q.tone,
                  )}
                >
                  <q.icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{q.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{q.desc}</span>
                </span>
                <ArrowRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </div>

          <Card>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold">Child modules</h2>
              <Badge variant="muted" className="ml-auto">
                Live from API
              </Badge>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {["attendance", "homework", "results"].map((key) => {
                const mod = modules[key];
                return (
                  <div key={key}>
                    <PendingModule
                      title={key.charAt(0).toUpperCase() + key.slice(1)}
                      description={
                        mod?.available === false
                          ? mod.message
                          : "This module will appear here once implemented on the backend."
                      }
                    />
                  </div>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
