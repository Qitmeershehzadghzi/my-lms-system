import { useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  Clock3,
  School,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { StatCard } from "@/components/common/StatCard";
import { Loader } from "@/components/common/Loader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { dashboardApi } from "@/services/dashboardApi";
import { adminApi } from "@/services/adminApi";
import { schoolApi } from "@/services/schoolApi";
import { formatDate, initials } from "@/utils/formatters";

/** Renders the platform-level stat cards from the backend counts. */
function PlatformCards({ counts }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard
        label="Total schools"
        value={counts.totalSchools ?? 0}
        icon={School}
        note="All tenants"
        delay={0}
      />
      <StatCard
        label="Active schools"
        value={counts.activeSchools ?? 0}
        icon={Building2}
        tone="teal"
        note="Currently live"
        delay={60}
      />
      <StatCard
        label="Suspended schools"
        value={counts.suspendedSchools ?? 0}
        icon={Building2}
        tone="amber"
        note="Paused"
        delay={120}
      />
      <StatCard
        label="Pending admins"
        value={counts.pendingAdmins ?? 0}
        icon={ShieldCheck}
        tone="violet"
        note="Awaiting approval"
        delay={180}
      />
      <StatCard
        label="Pending schools"
        value={counts.pendingSchoolRequests ?? 0}
        icon={Clock3}
        note="School requests"
        delay={240}
      />
    </div>
  );
}

export function Dashboard() {
  const { data, loading, refetch } = useFetch(() => dashboardApi.get(), []);
  const { admin } = useAuth();

  // Live platform feeds
  const { data: pendingAdmins, refetch: refetchAdmins } = useFetch(
    () => adminApi.getPendingApprovals(),
    [],
  );
  const { data: pendingSchools, refetch: refetchSchools } = useFetch(
    () => schoolApi.getSchoolRequests("pending"),
    [],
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
    toast.success(decision === "approve" ? "School request approved" : "School request rejected", {
      description: request.schoolName,
    });
    void refetchSchools();
    void refetch();
  };

  if (loading || !data) return <Loader label="Loading platform statistics…" />;

  const counts = data.counts ?? {};
  const adminList = pendingAdmins ?? [];
  const schoolList = pendingSchools ?? [];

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
              Platform command center
            </p>
            <h1 className="font-display text-2xl font-bold md:text-3xl">
              Welcome, {admin?.name?.split(" ")[0] || "Super Admin"}
            </h1>
            <p className="mt-1 text-sm text-white/80">
              Live status across every school on the platform.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/schools"
              className="shine inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-primary shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <School className="size-4" /> Manage schools
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/register-school"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20"
            >
              <Building2 className="size-4" /> Create workspace
            </Link>
          </div>
        </div>
      </div>

      <PlatformCards counts={counts} />

      <div className="space-y-6">
        <section className="surface-card p-5 animate-fade-up">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">Pending Admin Registrations</h2>
              <p className="text-sm text-muted-foreground">
                New school admin signups awaiting platform approval.
              </p>
            </div>
            <Link
              to="/approvals"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all ({adminList.length}) <ArrowRight className="size-3" />
            </Link>
          </div>

          {adminList.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {adminList.map((u) => (
                <li
                  key={u.id}
                  className="flex flex-col items-start justify-between gap-3 p-4 transition-colors hover:bg-primary-soft/20 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full gradient-brand text-xs font-bold text-white shadow-sm">
                      {initials(u.name)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{u.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {u.email} · Registered {formatDate(u.joinedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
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
                      className="text-destructive hover:border-destructive/40"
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
            <p className="py-2 text-sm text-muted-foreground">
              No pending admin approvals right now.
            </p>
          )}
        </section>

        <section className="surface-card p-5 animate-fade-up" style={{ animationDelay: "100ms" }}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold">School Creation Requests</h2>
              <p className="text-sm text-muted-foreground">
                Requests submitted by approved admins to create their school workspace.
              </p>
            </div>
            <Link
              to="/schools"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all ({schoolList.length}) <ArrowRight className="size-3" />
            </Link>
          </div>

          {schoolList.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {schoolList.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-col items-start justify-between gap-3 p-4 transition-colors hover:bg-primary-soft/20 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl gradient-brand text-white shadow-sm">
                      <School className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{s.schoolName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        Requested by {s.requestedByName} ({s.requestedByEmail}) · {s.city || "—"}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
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
                      className="text-destructive hover:border-destructive/40"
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
            <p className="py-2 text-sm text-muted-foreground">
              No pending school requests right now.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
