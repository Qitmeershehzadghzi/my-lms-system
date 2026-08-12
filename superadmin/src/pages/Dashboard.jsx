import { useState } from "react";
import {
  Building2,
  Check,
  Clock3,
  School,
  ShieldCheck,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Loader } from "@/components/common/Loader";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useFetch } from "@/hooks/useFetch";
import { dashboardApi } from "@/services/dashboardApi";
import { adminApi } from "@/services/adminApi";
import { schoolApi } from "@/services/schoolApi";
import { formatDate } from "@/utils/formatters";

/** Renders the platform-level stat cards from the backend counts. */
function PlatformCards({ counts }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard label="Total schools" value={counts.totalSchools ?? 0} icon={School} note="All tenants" />
      <StatCard label="Active schools" value={counts.activeSchools ?? 0} icon={Building2} tone="teal" note="Currently live" />
      <StatCard label="Suspended schools" value={counts.suspendedSchools ?? 0} icon={Building2} note="Paused" />
      <StatCard label="Pending admins" value={counts.pendingAdmins ?? 0} icon={ShieldCheck} note="Awaiting approval" />
      <StatCard label="Pending schools" value={counts.pendingSchoolRequests ?? 0} icon={Clock3} tone="teal" note="School requests" />
    </div>
  );
}

export function Dashboard() {
  const { data, loading, refetch } = useFetch(() => dashboardApi.get(), []);

  // Live platform feeds
  const { data: pendingAdmins, refetch: refetchAdmins } = useFetch(
    () => adminApi.getPendingApprovals(),
    []
  );
  const { data: pendingSchools, refetch: refetchSchools } = useFetch(
    () => schoolApi.getSchoolRequests("pending"),
    []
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

  if (loading || !data) return <Loader label="Loading platform statistics…" />;

  const counts = data.counts ?? {};
  const adminList = pendingAdmins ?? [];
  const schoolList = pendingSchools ?? [];

  return (
    <div>
      <PageHeader
        title="Platform Dashboard"
        subtitle="Live system status across every school on the platform."
      />

      <PlatformCards counts={counts} />

      <div className="mt-6 space-y-6">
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
    </div>
  );
}
