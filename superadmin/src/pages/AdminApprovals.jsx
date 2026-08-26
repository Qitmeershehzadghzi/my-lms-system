/** AdminApprovals — SUPERADMIN pending school-admin registrations.
 *  Data + approve/reject actions come from the backend /admin routes. */
import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, CheckCircle2, Clock3, Plus, ShieldCheck, UserCheck, Users, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { adminApi } from "@/services/adminApi";
import { formatDate } from "@/utils/formatters";

export function AdminApprovals() {
  const { data: pending, loading, refetch } = useFetch(() => adminApi.getPendingApprovals(), []);
  const [rejecting, setRejecting] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const rows = pending ?? [];

  const approve = async (user) => {
    setBusyId(user.id);
    const res = await adminApi.approve(user.id);
    setBusyId(null);
    if (!res.success) {
      toast.error(res.message || "Could not approve");
      return;
    }
    toast.success("Admin approved", { description: user.name });
    void refetch();
  };

  const reject = async () => {
    if (!rejecting) return;
    setBusyId(rejecting.id);
    const res = await adminApi.reject(rejecting.id);
    setBusyId(null);
    setRejecting(null);
    if (!res.success) {
      toast.error(res.message || "Could not reject");
      return;
    }
    toast.success("Registration rejected", { description: rejecting.name });
    void refetch();
  };

  const columns = [
    {
      key: "name",
      header: "Applicant",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: "joinedAt",
      header: "Requested",
      cell: (row) => <span className="text-sm">{formatDate(row.joinedAt)}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: () => <Badge variant="warning" className="font-normal">Pending Approval</Badge>,
    },
    {
      key: "actions",
      header: "",
      className: "w-44 text-right",
      cell: (row) => (
        <div className="flex justify-end gap-2">
          <Button size="sm" disabled={busyId === row.id} onClick={() => void approve(row)}>
            <Check className="size-4" /> Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-destructive hover:bg-destructive/10"
            disabled={busyId === row.id}
            onClick={() => setRejecting(row)}
          >
            <X className="size-4" /> Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Approvals"
        subtitle="Review, approve, or reject school-admin self-registrations."
      />

      {/* Stats row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-warning/10 text-warning">
              <Clock3 className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Pending Registrations</p>
              <p className="text-2xl font-bold font-display">{rows.length}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-success/10 text-success">
              <UserCheck className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Gate Status</p>
              <p className="text-sm font-semibold text-success">Security Gate Active</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-card">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Access Scope</p>
              <p className="text-sm font-semibold">Super Admin Master</p>
            </div>
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchable={false}
        emptyTitle="No pending admin approvals"
        emptyDescription="All school-admin self-registrations have been handled and approved."
      />

      <ConfirmDialog
        open={!!rejecting}
        onOpenChange={(open) => !open && setRejecting(null)}
        title={`Reject ${rejecting?.name}?`}
        description="They will not be able to log in or manage any school."
        confirmLabel="Reject"
        onConfirm={() => void reject()}
      />
    </div>
  );
}
