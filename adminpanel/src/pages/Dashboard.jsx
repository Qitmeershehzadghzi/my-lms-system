import { Link } from "react-router-dom";
import {
  ArrowRight,
  Banknote,
  BookOpen,
  Building2,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  School,
  ShieldCheck,
  Sparkles,
  Users,
  UsersRound,
} from "lucide-react";
import { StatCard } from "@/components/common/StatCard";
import { Loader } from "@/components/common/Loader";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { dashboardApi } from "@/services/dashboardApi";
import { formatDate, initials } from "@/utils/formatters";
import { cn } from "@/lib/utils";

/** Renders the role-appropriate stat cards from the backend counts. */
function CountCards({ role, counts }) {
  if (role === "admin") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Campuses"
          value={counts.totalCampuses ?? 0}
          icon={Building2}
          note="Across your school"
          delay={0}
        />
        <StatCard
          label="Principals"
          value={counts.totalPrincipals ?? 0}
          icon={ShieldCheck}
          tone="teal"
          note="Campus heads"
          delay={60}
        />
        <StatCard
          label="Teachers"
          value={counts.totalTeachers ?? 0}
          icon={Users}
          note="Teaching staff"
          delay={120}
        />
        <StatCard
          label="Students"
          value={counts.totalStudents ?? 0}
          icon={GraduationCap}
          tone="violet"
          note="Enrolled"
          delay={180}
        />
        <StatCard
          label="Parents"
          value={counts.totalParents ?? 0}
          icon={UsersRound}
          tone="amber"
          note="Linked guardians"
          delay={240}
        />
      </div>
    );
  }
  if (role === "principal") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Teachers"
          value={counts.totalTeachers ?? 0}
          icon={Users}
          note="Your campus"
          delay={0}
        />
        <StatCard
          label="Students"
          value={counts.totalStudents ?? 0}
          icon={GraduationCap}
          tone="violet"
          note="Your campus"
          delay={60}
        />
        <StatCard
          label="Parents"
          value={counts.totalParents ?? 0}
          icon={UsersRound}
          tone="amber"
          note="Linked guardians"
          delay={120}
        />
        <StatCard
          label="Classes"
          value={counts.totalClasses ?? 0}
          icon={School}
          tone="teal"
          note="Assigned sections"
          delay={180}
        />
      </div>
    );
  }
  return null;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function Dashboard() {
  const { admin } = useAuth();
  const role = String(admin?.role ?? "")
    .toLowerCase()
    .replace(/\s+/g, "");
  const { data, loading } = useFetch(() => dashboardApi.get(), []);

  if (loading || !data) return <Loader label="Loading school statistics…" />;

  const counts = data.counts ?? {};
  const recentAdmissions = data.lists?.recentAdmissions ?? [];

  const quickActions = [
    {
      label: "Attendance",
      icon: CalendarCheck,
      to: "/reports",
      sub: `${counts.todayAttendance ?? 0} present today`,
      tone: "from-primary to-violet",
    },
    {
      label: "Fee Collection",
      icon: Banknote,
      to: "/fees/collection",
      sub: `$${counts.totalFeeCollected ?? 0} collected`,
      tone: "from-teal to-sky",
    },
    {
      label: "Exams & Merit",
      icon: ClipboardList,
      to: "/exams",
      sub: "Schedules & Results",
      tone: "from-amber to-rose",
    },
    {
      label: "Content Library",
      icon: BookOpen,
      to: "/content",
      sub: "Digital Material",
      tone: "from-violet to-primary",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome hero — cinematic aurora banner */}
      <div className="relative overflow-hidden rounded-2xl bg-mesh p-6 text-white shadow-float sm:p-8 animate-fade-up">
        <div className="aurora opacity-80" />
        <div className="grain opacity-60" />
        <div className="orb right-[-4rem] top-[-4rem] size-72 bg-white/15 animate-float-slow" />
        <div className="orb bottom-[-5rem] right-40 size-56 bg-teal/25 animate-float" />
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
              <Sparkles className="size-3.5 text-teal" />
              {greeting()}, {admin?.name?.split(" ")[0] || "Admin"}
            </p>
            <h1 className="font-display text-2xl font-bold md:text-3xl">
              {admin?.school?.name || admin?.schoolName || "School Admin Panel"}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              Here's what's happening across your school today.
            </p>
          </div>
          {role === "admin" && !admin?.schoolId && (
            <Link
              to="/create-school"
              className="shine inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-primary shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <School className="size-4" /> Create your school
              <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      </div>

      <CountCards role={role} counts={counts} />

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="surface-card p-5 xl:col-span-2 animate-fade-up">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">Recent Admissions</h2>
              <p className="text-sm text-muted-foreground">
                Newest enrolled students fetched live from MongoDB.
              </p>
            </div>
            <Link
              to="/students"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all <ArrowRight className="size-3" />
            </Link>
          </div>
          {recentAdmissions.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {recentAdmissions.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-primary-soft/30"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full gradient-brand text-[11px] font-bold text-white shadow-sm">
                      {initials(s.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{s.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {s.grNumber || "GR pending"} · {s.email}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {s.joinedAt ? formatDate(s.joinedAt) : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No students enrolled in this school scope yet.
            </p>
          )}
        </section>

        <section className="surface-card p-5 animate-fade-up" style={{ animationDelay: "120ms" }}>
          <h2 className="font-display text-xl font-semibold">Quick Actions</h2>
          <p className="mb-4 text-sm text-muted-foreground">Jump straight into active modules.</p>

          <div className="space-y-3">
            {quickActions.map((a) => (
              <Link
                key={a.label}
                to={a.to}
                className="group flex items-center justify-between rounded-xl border border-border bg-muted/20 p-3 transition-all duration-200 hover:border-primary/30 hover:bg-primary-soft/30 hover:shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-md",
                      a.tone,
                    )}
                  >
                    <a.icon className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{a.label}</p>
                    <p className="text-xs text-muted-foreground">{a.sub}</p>
                  </div>
                </div>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
