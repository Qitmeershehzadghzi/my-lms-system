/** StaffAttendance — view and adjust attendance for support staff. */
import { useMemo, useState } from "react";
import { UsersRound } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { staffApi } from "@/services/staffApi";
import { attendanceApi } from "@/services/attendanceApi";
import { formatDate, toISODate } from "@/utils/formatters";
export function StaffAttendance() {
  const to = toISODate(new Date());
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 13);
  const [from, setFrom] = useState(toISODate(fromDate));
  const [status, setStatus] = useState("all");
  const {
    data: rows,
    loading,
    refetch,
  } = useFetch(() => staffApi.getStaffAttendance({ from, to, status }), [from, to, status]);
  const records = rows ?? [];
  const todaySummary = useMemo(() => {
    const todays = records.filter((r) => r.date === to);
    return {
      present: todays.filter((r) => r.status === "present").length,
      total: todays.length,
    };
  }, [records, to]);
  const toggleStatus = async (row) => {
    const next = row.status === "absent" ? "present" : "absent";
    const res = await attendanceApi.markAttendance(row.staffId, "staff");
    toast.success(next === "present" ? `${row.name} marked present` : "Status updated", {
      description: res.message,
    });
    void refetch();
  };
  const columns = [
    {
      key: "name",
      header: "Staff member",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.position}</p>
        </div>
      ),
    },
    { key: "date", header: "Date", sortable: true, cell: (row) => formatDate(row.date) },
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
      cell: (row) => (
        <Button variant="outline" size="sm" onClick={() => toggleStatus(row)}>
          Mark {row.status === "absent" ? "present" : "absent"}
        </Button>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="Staff Attendance"
        subtitle="Attendance records for non-teaching staff, with quick adjustments."
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <div className="space-y-1.5">
              <Label className="text-xs" htmlFor="sa-from">
                From
              </Label>
              <Input
                id="sa-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="present">Present</SelectItem>
                  <SelectItem value="absent">Absent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        }
      />

      <div className="surface-card mb-4 flex items-center gap-3 p-4">
        <UsersRound className="size-6 text-primary" />
        <div>
          <p className="text-sm font-medium">
            {todaySummary.present} of {todaySummary.total} staff present today
          </p>
          <p className="text-xs text-muted-foreground">Based on today's recorded entries.</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={records}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={15}
        searchable={false}
        emptyTitle="No staff attendance records"
        emptyDescription="Try a different date range."
      />
    </div>
  );
}
