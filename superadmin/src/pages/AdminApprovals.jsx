/** AdminApprovals — SUPERADMIN pending school-admin registrations.
 *  Data + approve/reject actions come from the backend /admin routes. */
import { useState } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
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
      cell: () => <Badge variant="secondary">Pending</Badge>,
    },
    {
      key: "actions",
      header: "",
      className: "w-44 text-right",
      cell: (row) => (
        <div className="flex justify-end gap-2">
          <Button
            size="sm"
            disabled={busyId === row.id}
            onClick={() => void approve(row)}
          >
            <Check className="size-4" /> Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="text-destructive"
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
    <div>
      <PageHeader
        title="Admin Approvals"
        subtitle="School-admin registrations awaiting your decision."
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchable={false}
        emptyTitle="No pending approvals"
        emptyDescription="All school-admin registrations have been handled."
      />

      <ConfirmDialog
        open={!!rejecting}
        onOpenChange={(open) => !open && setRejecting(null)}
        title={`Reject ${rejecting?.name}?`}
        description="They will not be able to log in and create their school."
        confirmLabel="Reject"
        onConfirm={() => void reject()}
      />

      <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="size-4" /> Super Admin · platform scope
      </div>
    </div>
  );
}
