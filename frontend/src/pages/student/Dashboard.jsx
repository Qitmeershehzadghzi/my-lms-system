import { Link } from "react-router-dom";
import {
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  BookOpen,
  Megaphone,
  Sparkles,
  ArrowRight,
  QrCode,
  FileText,
  Trophy,
  Clock3,
} from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { getDashboard } from "@/services/dashboardApi";
import { formatDate } from "@/utils/formatters";
import { cn } from "@/lib/utils";

/** Quick-access tiles — pure navigation, no new data. */
const QUICK_LINKS = [
  {
    to: "/student/timetable",
    label: "Timetable",
    desc: "Today's classes",
    icon: Clock3,
    tone: "from-primary to-violet",
  },
  {
    to: "/student/homework",
    label: "Homework",
    desc: "Upcoming tasks",
    icon: ClipboardList,
    tone: "from-teal to-sky",
  },
  {
    to: "/student/attendance",
    label: "Attendance",
    desc: "My record",
    icon: CalendarCheck,
    tone: "from-success to-teal",
  },
  {
    to: "/student/exam-results",
    label: "Results",
    desc: "Grades & merit",
    icon: Trophy,
    tone: "from-amber to-rose",
  },
  {
    to: "/student/content",
    label: "Class Content",
    desc: "Notes & books",
    icon: FileText,
    tone: "from-violet to-primary",
  },
  {
    to: "/student/qr",
    label: "My QR Card",
    desc: "ID card",
    icon: QrCode,
    tone: "from-sky to-primary",
  },
];

/**
 * Student dashboard — consumes the backend /api/dashboard response.
 * Counts/profile come from the API. Modules the backend has not implemented
 * yet are shown as "pending backend implementation" instead of fake data.
 */
export default function StudentDashboard() {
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

  const profile = data?.profile ?? user;
  const modules = data?.modules ?? {};

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="space-y-6">
      <PageHeader title={`${greeting}!`} subtitle="Here's your learning at a glance." />

      {/* Welcome banner — real profile from the backend */}
      <Card className="relative overflow-hidden gradient-brand-animated animate-gradient-x p-6 text-white shadow-float">
        <div className="aurora opacity-70" />
        <div className="grain opacity-50" />
        <div className="orb right-[-3rem] top-[-3rem] size-56 bg-white/15 animate-float-slow" />
        <div className="orb bottom-[-4rem] right-32 size-44 bg-teal/25 animate-float" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/80">
              <Sparkles className="size-3.5 text-teal" />
              {profile?.grNumber ? `GR ${profile.grNumber}` : "Student portal"}
            </div>
            <h1 className="font-display text-2xl font-bold md:text-3xl">{profile?.name}</h1>
            <div className="text-sm text-white/85">
              {profile?.classId
                ? "Keep up the great work — every class counts!"
                : "Your dashboard is ready and waiting."}
            </div>
          </div>
          <Link
            to="/student/timetable"
            className="shine inline-flex shrink-0 items-center gap-2 rounded-xl bg-white/95 px-4 py-2.5 text-sm font-semibold text-primary shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <CalendarCheck className="size-4" /> View timetable
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </Card>

      {/* Real account stats from the backend */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="GR number"
          value={profile?.grNumber ? profile.grNumber.split("-").pop() : "—"}
          hint="Student identity"
          accent="primary"
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <StatCard
          label="Joined"
          value={profile?.joinedAt ? formatDate(profile.joinedAt) : "—"}
          hint="Admission date"
          accent="teal"
          icon={<CalendarCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Account"
          value="Active"
          hint={profile?.email}
          accent="success"
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <StatCard
          label="Class"
          value={profile?.classId ? "Assigned" : "—"}
          hint="Class placement"
          accent="warning"
          icon={<BookOpen className="h-5 w-5" />}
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

      {/* Module availability — everything comes from the backend */}
      <Card>
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Megaphone className="h-4 w-4" />
          </span>
          <h2 className="font-display text-lg font-semibold">Your modules</h2>
          <Badge variant="muted" className="ml-auto">
            Live from API
          </Badge>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {["attendance", "timetable", "homework", "results"].map((key) => {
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
