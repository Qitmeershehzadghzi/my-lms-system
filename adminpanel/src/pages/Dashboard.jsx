import { useState } from "react";
import {
  Banknote,
  Building2,
  CalendarCheck,
  Check,
  Clock3,
  GraduationCap,
  School,
  ShieldCheck,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Loader } from "@/components/common/Loader";
import { PendingModule } from "@/components/common/PendingModule";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { dashboardApi } from "@/services/dashboardApi";
import { adminApi } from "@/services/adminApi";
import { schoolApi } from "@/services/schoolApi";
import { formatDate } from "@/utils/formatters";

/** Renders the role-appropriate stat cards from the backend counts. */
function CountCards({ role, counts }) {
  if (role === "superadmin") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total schools" value={counts.totalSchools ?? 0} icon={School} note="All tenants" />
        <StatCard label="Active schools" value={counts.activeSchools ?? 0} icon={Building2} tone="teal" note="Currently live" />
        <StatCard label="Suspended schools" value={counts.suspendedSchools ?? 0} icon={Building2} note="Paused" />
        <StatCard label="Pending admins" value={counts.pendingAdmins ?? 0} icon={ShieldCheck} note="Awaiting approval" />
        <StatCard label="Pending schools" value={counts.pendingSchoolRequests ?? 0} icon={Clock3} tone="teal" note="School requests" />
        <StatCard label="Total admins" value={counts.totalAdmins ?? 0} icon={ShieldCheck} note="All admin accounts" />
      </div>
    );
  }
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
  const { data, loading, refetch } = useFetch(() => dashboardApi.get(), []);
  
  // SuperAdmin extra live feeds
  const { data: pendingAdmins, refetch: refetchAdmins } = useFetch(
    () => (role === "superadmin" ? adminApi.getPendingApprovals() : Promise.resolve({ data: [] })),
    [role]
  );
  const { data: pendingSchools, refetch: refetchSchools } = useFetch(
    () => (role === "superadmin" ? schoolApi.getSchoolRequests("pending") : Promise.resolve({ data: [] })),
    [role]
  );

  const [busyId, setBusyId] = useState(null);

  const handleApproveAdmin = async (user) => {
    setBusyId(user.id);
    const res = await adminApi.approve(user.id);
    setBusyId(null);
    if (!res.success) {
      toast.error(res.message || "Could not approve admin");
      return;
    }
    toast.success("Admin approved", { description: `${user.name} can now log in!` });
    void refetchAdmins();
    void refetch();
  };

  const handleRejectAdmin = async (user) => {
    setBusyId(user.id);
    const res = await adminApi.reject(user.id);
    setBusyId(null);
    if (!res.success) {
      toast.error(res.message || "Could not reject admin");
      return;
    }
    toast.success("Admin registration rejected", { description: user.name });
    void refetchAdmins();
    void refetch();
  };

  const handleDecideSchoolRequest = async (request, decision) => {
    setBusyId(request.id);
    const res =
      decision === "approve"
        ? await schoolApi.approveSchoolRequest(request.id)
        : await schoolApi.rejectSchoolRequest(request.id);
    setBusyId(null);
    if (!res.success) {
      toast.error(res.message || `Could not ${decision} school request`);
      return;
    }
    toast.success(
      decision === "approve" ? "School request approved" : "School request rejected",
      { description: request.schoolName }
    );
    void refetchSchools();
    void refetch();
  };

  if (loading || !data) return <Loader label="Loading school statistics…" />;

  const counts = data.counts ?? {};
  const recentAdmissions = data.lists?.recentAdmissions ?? [];
  const adminList = pendingAdmins ?? [];
  const schoolList = pendingSchools ?? [];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Live statistics from the backend — no hardcoded numbers."
      />

      {/* Admin: show Create School prompt if no school yet */}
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

      {/* SuperAdmin View: Live Admin Approvals + Live School Requests */}
      {role === "superadmin" && (
        <div className="mt-6 space-y-6">
          {/* Pending Admin Registrations */}
          <section className="surface-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-xl font-semibold">Pending Admin Registrations</h2>
                <p className="text-sm text-muted-foreground">
                  New school admin signups awaiting platform approval.
                </p>
              </div>
              <Link to="/approvals" className="text-xs text-primary font-medium hover:underline">
                View all ({adminList.length})
              </Link>
            </div>

            {adminList.length ? (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {adminList.map((u) => (
                  <li key={u.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-medium text-sm">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.email} · Registered {formatDate(u.joinedAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        disabled={busyId === u.id}
                        onClick={() => void handleApproveAdmin(u)}
                      >
                        <Check className="size-4" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive"
                        disabled={busyId === u.id}
                        onClick={() => void handleRejectAdmin(u)}
                      >
                        <X className="size-4" /> Reject
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground py-2">No pending admin approvals right now.</p>
            )}
          </section>

          {/* Pending School Creation Requests */}
          <section className="surface-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-xl font-semibold">School Creation Requests</h2>
                <p className="text-sm text-muted-foreground">
                  Requests submitted by approved admins to create their school workspace.
                </p>
              </div>
              <Link to="/schools" className="text-xs text-primary font-medium hover:underline">
                View all ({schoolList.length})
              </Link>
            </div>

            {schoolList.length ? (
              <ul className="divide-y divide-border rounded-xl border border-border">
                {schoolList.map((s) => (
                  <li key={s.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-medium text-sm">{s.schoolName}</p>
                      <p className="text-xs text-muted-foreground">Requested by {s.requestedByName} ({s.requestedByEmail}) · {s.city || "—"}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        disabled={busyId === s.id}
                        onClick={() => void handleDecideSchoolRequest(s, "approve")}
                      >
                        <Check className="size-4" /> Approve & Create School
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-destructive"
                        disabled={busyId === s.id}
                        onClick={() => void handleDecideSchoolRequest(s, "reject")}
                      >
                        <X className="size-4" /> Reject
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground py-2">No pending school requests right now.</p>
            )}
          </section>
        </div>
      )}

      {/* Non-SuperAdmin View (Admin / Principal) */}
      {role !== "superadmin" && (
        <div className="mt-6 grid gap-4 xl:grid-cols-3">
          <section className="surface-card p-5 xl:col-span-2">
            <h2 className="font-display text-xl font-semibold">Recent admissions</h2>
            <p className="mb-3 text-sm text-muted-foreground">
              Newest students in your scope (from the backend).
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
              <p className="text-sm text-muted-foreground">No recent admissions yet.</p>
            )}
          </section>

          <section className="surface-card p-5">
            <h2 className="font-display text-xl font-semibold">Modules</h2>
            <p className="mb-3 text-sm text-muted-foreground">
              Module availability as reported by the backend.
            </p>
            <div className="space-y-3">
              <PendingModule
                title="Attendance"
                description="Attendance dashboards will appear here once the attendance module ships."
              />
              <PendingModule
                title="Fees"
                description="Fee collection and dues reports are pending backend implementation."
              />
              <PendingModule
                title="Content & Exams"
                description="Content library and exam modules are pending backend implementation."
              />
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
