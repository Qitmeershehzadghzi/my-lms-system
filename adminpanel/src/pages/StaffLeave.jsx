/** StaffLeave — review and approve/reject leave requests from staff and teachers. */
import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { staffApi } from "@/services/staffApi";
import { formatDate } from "@/utils/formatters";
export function StaffLeave() {
  const [status, setStatus] = useState("all");
  const { data: requests, loading, refetch } = useFetch(() => staffApi.getLeaveRequests(), []);
  const rows = useMemo(() => {
    let list = requests ?? [];
    if (status !== "all") list = list.filter((r) => r.status === status);
    return list;
  }, [requests, status]);
  const decide = async (row, next) => {
    const res = await staffApi.setLeaveStatus(row.id, next);
    toast.success(res.message, { description: `${row.personName} · ${row.type} leave` });
    void refetch();
  };
  const columns = [
    {
      key: "personName",
      header: "Requested by",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.personName}</p>
          <p className="text-xs text-muted-foreground capitalize">{row.personType}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortable: true,
      cell: (row) => (
        <Badge variant="secondary" className="font-normal capitalize">
          {row.type}
        </Badge>
      ),
    },
    {
      key: "from",
      header: "Dates",
      value: (row) => `${row.from}→${row.to}`,
      cell: (row) => (
        <span className="text-sm">
          {formatDate(row.from)} → {formatDate(row.to)} ({row.days}d)
        </span>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      sortable: true,
      cell: (row) => <span className="max-w-56 truncate text-sm">{row.reason}</span>,
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      header: "",
      className: "w-28 text-right",
      cell: (row) =>
        row.status === "pending" ? (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Approve"
              className="text-primary"
              onClick={() => decide(row, "approved")}
            >
              <Check className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Reject"
              className="text-destructive"
              onClick={() => decide(row, "rejected")}
            >
              <X className="size-4" />
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="Staff Leave"
        subtitle="Approve or reject leave requests from teachers and support staff."
        actions={
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All requests</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={12}
        searchPlaceholder="Search by name or reason…"
        emptyTitle="No leave requests"
        emptyDescription="Requests from staff and teachers will appear here."
      />
    </div>
  );
}
