import { useState } from "react";
import { Check, X, Plus, Calendar, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { staffApi } from "@/services/staffApi";

export function StaffLeave() {
  const { data: leavesData, loading, refetch } = useFetch(() => staffApi.getLeaves(), []);
  const { data: staffData } = useFetch(() => staffApi.getStaff(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [staffId, setStaffId] = useState("");
  const [leaveType, setLeaveType] = useState("casual");
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(leavesData?.data)
    ? leavesData.data
    : Array.isArray(leavesData)
      ? leavesData
      : [];
  const staffList = Array.isArray(staffData?.data)
    ? staffData.data
    : Array.isArray(staffData)
      ? staffData
      : [];

  const handleUpdateStatus = async (id, status) => {
    if (!id) return;
    const res = await staffApi.updateLeaveStatus(id, { status });
    if (res.success) {
      toast.success(`Leave application marked as ${status}`);
      void refetch();
    } else {
      toast.error(res.message || "Could not update leave status");
    }
  };

  const handleCreateLeave = async () => {
    if (!staffId || !reason.trim()) {
      toast.error("Staff member and reason are required");
      return;
    }
    setBusy(true);
    const res = await staffApi.createLeave({
      staffId,
      leaveType,
      startDate,
      endDate,
      reason: reason.trim(),
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not record leave application");
      return;
    }
    toast.success("Leave application submitted successfully");
    setStaffId("");
    setReason("");
    setModalOpen(false);
    void refetch();
  };

  const columns = [
    {
      key: "staff",
      header: "Staff Member",
      cell: (r) => (
        <div>
          <p className="font-semibold text-sm text-foreground">{r.staffId?.name || "Staff"}</p>
          <span className="text-xs text-muted-foreground">
            {r.staffId?.role?.toUpperCase()} {r.staffId?.email ? `· ${r.staffId.email}` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "leaveType",
      header: "Leave Type",
      cell: (r) => <Badge variant="outline" className="capitalize">{r.leaveType}</Badge>,
    },
    {
      key: "dates",
      header: "Duration",
      cell: (r) => (
        <span className="font-mono text-xs text-foreground">
          {new Date(r.startDate).toLocaleDateString("en-GB")} — {new Date(r.endDate).toLocaleDateString("en-GB")}
        </span>
      ),
    },
    { key: "reason", header: "Reason", cell: (r) => <span className="text-xs text-muted-foreground">{r.reason}</span> },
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
      cell: (r) => {
        const targetId = r.id || r._id;
        return r.status === "pending" ? (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
              onClick={() => void handleUpdateStatus(targetId, "approved")}
            >
              <Check className="size-3.5 mr-1" /> Approve
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
              onClick={() => void handleUpdateStatus(targetId, "rejected")}
            >
              <X className="size-3.5 mr-1" /> Reject
            </Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            Processed {r.approvedBy ? `by ${r.approvedBy.name}` : ""}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Leave Applications"
        subtitle="Review, approve, and record casual, medical, and unpaid leave requests for staff and teachers."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Record Leave Application
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id || r._id}
        searchPlaceholder="Filter leave requests by staff name or reason..."
        emptyTitle="No leave applications found"
        emptyDescription="Submitted staff leave requests will appear here for admin review."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Record Staff Leave"
        description="Submit a leave application on behalf of a teacher or staff member."
        footer={
          <Button disabled={!staffId || !reason.trim() || busy} onClick={() => void handleCreateLeave()}>
            {busy ? "Saving..." : "Submit Leave Application"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Staff Member *</Label>
            <select
              className="field field-select h-10"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
            >
              <option value="">Select Staff / Teacher</option>
              {staffList.map((s) => (
                <option key={s.id || s._id} value={s.id || s._id}>
                  {s.name} ({s.role?.toUpperCase()}) {s.email ? `· ${s.email}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Leave Type</Label>
            <select
              className="field field-select h-10"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
            >
              <option value="casual">Casual Leave</option>
              <option value="medical">Medical / Sick Leave</option>
              <option value="unpaid">Unpaid Leave</option>
              <option value="earned">Earned Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>End Date</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Reason *</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Urgent family matter / Medical appointment"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
