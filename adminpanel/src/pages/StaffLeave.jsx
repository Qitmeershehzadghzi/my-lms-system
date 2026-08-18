import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { staffApi } from "@/services/staffApi";

export function StaffLeave() {
  const { data: leavesData, loading, refetch } = useFetch(() => staffApi.getLeaves(), []);
  const rows = Array.isArray(leavesData?.data)
    ? leavesData.data
    : Array.isArray(leavesData)
      ? leavesData
      : [];

  const handleUpdateStatus = async (id, status) => {
    const res = await staffApi.updateLeaveStatus(id, { status });
    if (res.success) {
      toast.success(`Leave request ${status}`);
      void refetch();
    } else {
      toast.error(res.message || "Action failed");
    }
  };

  const columns = [
    {
      key: "staff",
      header: "Staff Member",
      cell: (r) => `${r.staffId?.name || "Staff"} (${r.staffId?.role || "Staff"})`,
    },
    {
      key: "leaveType",
      header: "Leave Type",
      cell: (r) => <Badge variant="outline">{r.leaveType}</Badge>,
    },
    {
      key: "dates",
      header: "Duration",
      cell: (r) =>
        `${new Date(r.startDate).toLocaleDateString()} - ${new Date(r.endDate).toLocaleDateString()}`,
    },
    { key: "reason", header: "Reason", cell: (r) => r.reason },
    {
      key: "status",
      header: "Status",
      cell: (r) => {
        const v =
          r.status === "approved"
            ? "default"
            : r.status === "rejected"
              ? "destructive"
              : "secondary";
        return <Badge variant={v}>{r.status?.toUpperCase()}</Badge>;
      },
    },
    {
      key: "actions",
      header: "Actions",
      cell: (r) =>
        r.status === "pending" ? (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleUpdateStatus(r.id, "approved")}
            >
              <Check className="size-4 mr-1 text-success" /> Approve
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleUpdateStatus(r.id, "rejected")}
            >
              <X className="size-4 mr-1 text-rose" /> Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">Processed</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Staff Leave Requests"
        subtitle="Review and process casual, medical, and earned leave requests."
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Filter leave requests..."
        emptyTitle="No leave requests pending"
        emptyDescription="Staff members can submit leave applications."
      />
    </div>
  );
}
