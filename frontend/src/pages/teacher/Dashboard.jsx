import { Link } from "react-router-dom";
import {
  Users,
  BookOpen,
  ClipboardList,
  GraduationCap,
  Sparkles,
  ArrowRight,
  Upload,
  ClipboardEdit,
  ListChecks,
  Award,
  BookMarked,
} from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { getDashboard } from "@/services/dashboardApi";
import { cn } from "@/lib/utils";

/** Quick-access tiles — pure navigation, no new data. */
const QUICK_LINKS = [
  {
    to: "/teacher/classes",
    label: "My Classes",
    desc: "Rosters & sections",
    icon: Users,
    tone: "from-primary to-violet",
  },
  {
    to: "/teacher/timetable",
    label: "Timetable",
    desc: "Teaching schedule",
    icon: BookOpen,
    tone: "from-teal to-sky",
  },
  {
    to: "/teacher/mark",
    label: "Mark Attendance",
    desc: "Take today's roll",
    icon: ClipboardEdit,
    tone: "from-success to-teal",
  },
  {
    to: "/teacher/homework",
    label: "Post Homework",
    desc: "New assignment",
    icon: ClipboardList,
    tone: "from-amber to-rose",
  },
  {
    to: "/teacher/upload",
    label: "Upload Content",
    desc: "Share materials",
    icon: Upload,
    tone: "from-violet to-primary",
  },
  {
    to: "/teacher/marks",
    label: "Enter Marks",
    desc: "Exam results",
    icon: Award,
    tone: "from-sky to-primary",
  },
  {
    to: "/teacher/grade-homework",
    label: "Grade Homework",
    desc: "Review submissions",
    icon: ListChecks,
    tone: "from-teal to-success",
  },
  {
    to: "/teacher/lesson-plans",
    label: "Lesson Plans",
    desc: "Weekly plans",
    icon: BookMarked,
    tone: "from-rose to-amber",
  },
];

/**
 * Teacher dashboard — consumes the backend /api/dashboard response.
 * All counts come from the API (assignedClasses, studentsInClasses).
 * Modules not yet on the backend are shown as pending implementation.
 */
export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data, loading } = useFetch(() => getDashboard(), []);

  if (loading)
    return (
      <div className="space-y-6">
        <Skeleton className="h-44 w-full rounded-3xl" />
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    );

  const counts = data?.counts ?? {};
  const modules = data?.modules ?? {};

  return (
    <div className="space-y-6">
      <PageHeader title="Teacher Dashboard" subtitle="Everything you need for today's lessons." />

      <Card className="relative overflow-hidden gradient-primary p-6 text-primary-foreground shadow-float">
        <div className="aurora opacity-60" />
        <div className="grain opacity-40" />
        <div className="orb right-[-3rem] top-[-3rem] size-52 bg-white/15 animate-float-slow" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-primary-foreground/80">
              <Sparkles className="size-3.5 text-teal" /> Welcome back
            </div>
            <h1 className="mt-1 font-display text-2xl font-semibold md:text-3xl">{user?.name}</h1>
            <div className="mt-1 text-sm text-primary-foreground/90">
              {user?.subject ? `${user.subject} · ` : ""}
              {user?.employeeNo ? `Staff ${user.employeeNo}` : "Teacher account"}
            </div>
          </div>
          <Link
            to="/teacher/mark"
            className="shine inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-primary shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <ClipboardEdit className="size-4" /> Mark attendance
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Assigned classes"
          value={counts.assignedClasses ?? 0}
          hint="From backend"
          accent="primary"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Students"
          value={counts.studentsInClasses ?? 0}
          hint="In your classes"
          accent="teal"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="GR number"
          value={user?.grNumber ? "Issued" : "—"}
          hint="Staff identity"
          accent="warning"
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <StatCard
          label="Account"
          value="Active"
          hint={user?.email}
          accent="success"
          icon={<ClipboardList className="h-5 w-5" />}
        />
      </div>

      {/* Quick access — navigation tiles */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
          <h2 className="font-display text-lg font-semibold">Teaching modules</h2>
          <Badge variant="muted" className="ml-auto">
            Live from API
          </Badge>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {["attendance", "homework"].map((key) => {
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
    </div>
  );
}
