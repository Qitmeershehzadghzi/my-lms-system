import { useState } from "react";
import { Plus } from "lucide-react";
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
import { teacherApi } from "@/services/teacherApi";

export function StaffAttendance() {
  const { data: attendanceData, loading, refetch } = useFetch(() => staffApi.getAttendance(), []);
  const { data: teachersData } = useFetch(() => teacherApi.getTeachers(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [staffId, setStaffId] = useState("");
  const [status, setStatus] = useState("present");
  const [checkIn, setCheckIn] = useState("08:00 AM");
  const [checkOut, setCheckOut] = useState("02:00 PM");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(attendanceData?.data)
    ? attendanceData.data
    : Array.isArray(attendanceData)
      ? attendanceData
      : [];
  const teachersList = Array.isArray(teachersData?.data)
    ? teachersData.data
    : Array.isArray(teachersData)
      ? teachersData
      : [];

  const handleMark = async () => {
    if (!staffId) {
      toast.error("Please select a staff member");
      return;
    }
    setBusy(true);
    const res = await staffApi.markAttendance({
      staffId,
      status,
      checkIn,
      checkOut,
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not mark staff attendance");
      return;
    }
    toast.success("Staff attendance recorded");
    setStaffId("");
    setModalOpen(false);
    void refetch();
  };

  const columns = [
    {
      key: "staff",
      header: "Staff Member",
      cell: (r) => `${r.staffId?.name || "Staff"} (${r.staffId?.role?.toUpperCase() || "STAFF"})`,
    },
    { key: "date", header: "Date", cell: (r) => new Date(r.date).toLocaleDateString() },
    {
      key: "status",
      header: "Status",
      cell: (r) => (
        <Badge variant={r.status === "present" ? "default" : "secondary"}>
          {r.status?.toUpperCase()}
        </Badge>
      ),
    },
    { key: "checkIn", header: "Check In", cell: (r) => r.checkIn || "N/A" },
    { key: "checkOut", header: "Check Out", cell: (r) => r.checkOut || "N/A" },
  ];

  return (
    <div>
      <PageHeader
        title="Staff Attendance"
        subtitle="Track teacher and staff daily check-ins and working hours."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Mark Staff Attendance
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Filter staff attendance..."
        emptyTitle="No staff attendance logged today"
        emptyDescription="Record daily staff attendance and check-in times."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Mark Staff Attendance"
        description="Select a teacher or staff member to log check-in."
        footer={
          <Button disabled={!staffId || busy} onClick={() => void handleMark()}>
            {busy ? "Saving..." : "Save Attendance"}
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
              <option value="">Select Teacher / Staff</option>
              {teachersList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.email})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-4">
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
                <option value="leave">Leave</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Check In</Label>
              <Input
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                placeholder="08:00 AM"
              />
            </div>
            <div className="space-y-2">
              <Label>Check Out</Label>
              <Input
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                placeholder="02:00 PM"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
