import { useState } from "react";
import { Plus, Pencil, CheckCircle2, Clock } from "lucide-react";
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

export function StaffAttendance() {
  const { data: attendanceData, loading, refetch } = useFetch(() => staffApi.getAttendance(), []);
  const { data: staffData } = useFetch(() => staffApi.getStaff(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [staffId, setStaffId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [status, setStatus] = useState("present");
  const [checkIn, setCheckIn] = useState("08:00 AM");
  const [checkOut, setCheckOut] = useState("02:00 PM");
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(attendanceData?.data)
    ? attendanceData.data
    : Array.isArray(attendanceData)
      ? attendanceData
      : [];
  const staffList = Array.isArray(staffData?.data)
    ? staffData.data
    : Array.isArray(staffData)
      ? staffData
      : [];

  const openMarkModal = () => {
    setEditing(null);
    setStaffId("");
    setDate(new Date().toISOString().split("T")[0]);
    setStatus("present");
    setCheckIn("08:00 AM");
    setCheckOut("02:00 PM");
    setRemarks("");
    setModalOpen(true);
  };

  const openEditModal = (r) => {
    setEditing(r);
    setStaffId(r.staffId?._id || r.staffId?.id || r.staffId || "");
    setDate(r.date ? new Date(r.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]);
    setStatus(r.status || "present");
    setCheckIn(r.checkIn || "08:00 AM");
    setCheckOut(r.checkOut || "02:00 PM");
    setRemarks(r.remarks || "");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!staffId) {
      toast.error("Please select a staff member");
      return;
    }
    setBusy(true);
    const res = await staffApi.markAttendance({
      staffId,
      date,
      status,
      checkIn: checkIn.trim(),
      checkOut: checkOut.trim(),
      remarks: remarks.trim(),
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not save staff attendance");
      return;
    }
    toast.success(editing ? "Attendance record updated" : "Staff attendance recorded");
    setModalOpen(false);
    setEditing(null);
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
            {r.staffId?.role?.toUpperCase()} {r.staffId?.designation ? `· ${r.staffId.designation}` : ""}
          </span>
        </div>
      ),
    },
    { key: "date", header: "Date", cell: (r) => new Date(r.date).toLocaleDateString("en-GB") },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge
          variant={
            r.status === "present"
              ? "default"
              : r.status === "late"
                ? "secondary"
                : r.status === "leave"
                  ? "outline"
                  : "destructive"
          }
        >
          {r.status?.toUpperCase()}
        </Badge>
      ),
    },
    {
      key: "checkIn",
      header: "Check In",
      cell: (r) => (
        <span className="font-mono text-xs text-foreground font-medium">
          {r.checkIn || "—"}
        </span>
      ),
    },
    {
      key: "checkOut",
      header: "Check Out",
      cell: (r) => (
        <span className="font-mono text-xs text-foreground font-medium">
          {r.checkOut || "—"}
        </span>
      ),
    },
    {
      key: "remarks",
      header: "Remarks",
      cell: (r) => <span className="text-xs text-muted-foreground">{r.remarks || "—"}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "w-20 text-right",
      cell: (r) => (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Edit attendance"
          onClick={() => openEditModal(r)}
        >
          <Pencil className="size-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff Attendance"
        subtitle="Track and adjust daily check-in, check-out, and working hours for teachers, staff, and principals."
        actions={
          <Button onClick={openMarkModal}>
            <Plus className="size-4 mr-2" /> Mark Staff Attendance
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id || r._id}
        searchPlaceholder="Filter staff attendance..."
        emptyTitle="No staff attendance logged today"
        emptyDescription="Record daily staff attendance and check-in times."
      />

      <Modal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditing(null);
        }}
        title={editing ? `Edit Attendance — ${editing.staffId?.name || "Staff"}` : "Mark Staff Attendance"}
        description="Log or modify daily check-in and check-out times for school staff and principals."
        footer={
          <Button disabled={!staffId || busy} onClick={() => void handleSave()}>
            {busy ? "Saving..." : editing ? "Update Record" : "Save Attendance"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Staff Member (Teacher, Staff, or Principal) *</Label>
            <select
              className="field field-select h-10"
              value={staffId}
              disabled={!!editing}
              onChange={(e) => setStaffId(e.target.value)}
            >
              <option value="">Select Staff / Principal</option>
              {staffList.map((t) => (
                <option key={t.id || t._id} value={t.id || t._id}>
                  {t.name} ({t.role?.toUpperCase()}) {t.email ? `· ${t.email}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <select
                className="field field-select h-10"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="leave">On Leave</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Check In Time</Label>
              <Input
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                placeholder="e.g. 08:00 AM"
              />
            </div>
            <div className="space-y-2">
              <Label>Check Out Time</Label>
              <Input
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                placeholder="e.g. 02:00 PM"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Remarks / Notes (Optional)</Label>
            <Input
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Late by 15 mins due to rain"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
