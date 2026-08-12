import { Link } from "react-router-dom";
import {
  Banknote,
  BookOpen,
  Building2,
  CalendarCheck,
  ClipboardList,
  GraduationCap,
  School,
  ShieldCheck,
  Users,
  UsersRound,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Loader } from "@/components/common/Loader";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { dashboardApi } from "@/services/dashboardApi";
import { formatDate } from "@/utils/formatters";

/** Renders the role-appropriate stat cards from the backend counts. */
function CountCards({ role, counts }) {
  if (role === "admin") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Campuses" value={counts.totalCampuses ?? 0} icon={Building2} note="Across your school" />
        <StatCard label="Principals" value={counts.totalPrincipals ?? 0} icon={ShieldCheck} tone="teal" note="Campus heads" />
        <StatCard label="Teachers" value={counts.totalTeachers ?? 0} icon={Users} note="Teaching staff" />
        <StatCard label="Students" value={counts.totalStudents ?? 0} icon={GraduationCap} tone="teal" note="Enrolled" />
        <StatCard label="Parents" value={counts.totalParents ?? 0} icon={UsersRound} note="Linked guardians" />
      </div>
    );
  }
  if (role === "principal") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Teachers" value={counts.totalTeachers ?? 0} icon={Users} note="Your campus" />
        <StatCard label="Students" value={counts.totalStudents ?? 0} icon={GraduationCap} tone="teal" note="Your campus" />
        <StatCard label="Parents" value={counts.totalParents ?? 0} icon={UsersRound} note="Linked guardians" />
        <StatCard label="Classes" value={counts.totalClasses ?? 0} icon={School} note="Assigned sections" />
      </div>
    );
  }
  return null;
}

export function Dashboard() {
  const { admin } = useAuth();
  const role = String(admin?.role ?? "").toLowerCase().replace(/\s+/g, "");
  const { data, loading } = useFetch(() => dashboardApi.get(), []);

  if (loading || !data) return <Loader label="Loading school statistics…" />;

  const counts = data.counts ?? {};
  const recentAdmissions = data.lists?.recentAdmissions ?? [];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Live system status & statistics connected directly to the backend."
      />

      {role === "admin" && !admin?.schoolId && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-primary/30 bg-primary-soft/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Your school is not set up yet</h2>
            <p className="text-sm text-muted-foreground">
              Create your school to unlock campuses, principals, students and ID cards.
            </p>
          </div>
          <Link
            to="/create-school"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <School className="size-4" /> Create your school
          </Link>
        </div>
      )}

      <CountCards role={role} counts={counts} />

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <section className="surface-card p-5 xl:col-span-2">
          <h2 className="font-display text-xl font-semibold">Recent Admissions</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Newest enrolled students fetched live from MongoDB.
          </p>
          {recentAdmissions.length ? (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {recentAdmissions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {s.grNumber || "GR pending"} · {s.email}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {s.joinedAt ? formatDate(s.joinedAt) : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No students enrolled in this school scope yet.</p>
          )}
        </section>

        <section className="surface-card p-5 space-y-4">
          <h2 className="font-display text-xl font-semibold">Module Actions</h2>
          <p className="text-sm text-muted-foreground">
            Quick access to active roadmap modules.
          </p>

          <div className="space-y-3">
            <div className="p-3 rounded-lg border border-border bg-muted/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CalendarCheck className="size-5 text-primary" />
                <div>
                  <p className="font-semibold text-sm">Attendance</p>
                  <p className="text-xs text-muted-foreground">Today: {counts.todayAttendance ?? 0} present</p>
                </div>
              </div>
              <Link to="/reports" className="text-xs font-medium text-primary hover:underline">
                Reports →
              </Link>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Banknote className="size-5 text-emerald-600" />
                <div>
                  <p className="font-semibold text-sm">Fee Collection</p>
                  <p className="text-xs text-muted-foreground">${counts.totalFeeCollected ?? 0} collected</p>
                </div>
              </div>
              <Link to="/fees/collection" className="text-xs font-medium text-primary hover:underline">
                Collect →
              </Link>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ClipboardList className="size-5 text-indigo-600" />
                <div>
                  <p className="font-semibold text-sm">Exams & Merit</p>
                  <p className="text-xs text-muted-foreground">Schedules & Results</p>
                </div>
              </div>
              <Link to="/exams" className="text-xs font-medium text-primary hover:underline">
                Exams →
              </Link>
            </div>

            <div className="p-3 rounded-lg border border-border bg-muted/20 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <BookOpen className="size-5 text-amber-600" />
                <div>
                  <p className="font-semibold text-sm">Content Library</p>
                  <p className="text-xs text-muted-foreground">Digital Material</p>
                </div>
              </div>
              <Link to="/content" className="text-xs font-medium text-primary hover:underline">
                Library →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
