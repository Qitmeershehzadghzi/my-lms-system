import { useState } from "react";
import { Plus, RotateCcw, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFetch } from "@/hooks/useFetch";
import { attendanceApi } from "@/services/attendanceApi";
import { studentApi } from "@/services/studentApi";
import { teacherApi } from "@/services/teacherApi";
import { staffApi } from "@/services/staffApi";

export function AttendanceReports() {
  const [date, setDate] = useState("");
  const [role, setRole] = useState("all");
  const [status, setStatus] = useState("all");

  // Modal State for Manual Attendance Entry
  const [modalOpen, setModalOpen] = useState(false);
  const [markCategory, setMarkCategory] = useState("student"); // "student" or "staff"
  const [targetId, setTargetId] = useState("");
  const [markStatus, setMarkStatus] = useState("present");
  const [markDate, setMarkDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [saving, setSaving] = useState(false);

  const {
    data: reportData,
    loading,
    refetch,
  } = useFetch(() => attendanceApi.getReports({ date, role, status }), [date, role, status]);

  const { data: studentsData } = useFetch(() => studentApi.getStudents(), []);
  const { data: teachersData } = useFetch(() => teacherApi.getTeachers(), []);
  const { data: staffData } = useFetch(() => staffApi.getStaff(), []);

  const studentsList = Array.isArray(studentsData?.data)
    ? studentsData.data
    : Array.isArray(studentsData)
      ? studentsData
      : [];
  const teachersList = Array.isArray(teachersData?.data)
    ? teachersData.data
    : Array.isArray(teachersData)
      ? teachersData
      : [];
  const staffMembersList = Array.isArray(staffData?.data)
    ? staffData.data
    : Array.isArray(staffData)
      ? staffData
      : [];

  // Teachers come from BOTH /teachers and /staff — merge and dedupe by id so
  // React keys stay unique (previously caused "two children with the same key").
  // Only people whose attendance can actually be marked (teacher / staff) are
  // selectable — admins and principals are never shown in this dropdown.
  const personId = (p) => p?.id || p?._id;
  const isMarkableStaff = (p) => {
    const role = String(p?.role || "").toLowerCase();
    return role === "teacher" || role === "staff" || role === "principal";
  };
  const mergedPeople = [...teachersList, ...staffMembersList];
  const seenPeople = new Set();
  const staffAndTeachers = mergedPeople.filter((p) => {
    const id = personId(p);
    if (!id || seenPeople.has(id) || !isMarkableStaff(p)) return false;
    seenPeople.add(id);
    return true;
  });

  const summary = reportData?.summary ||
    reportData?.data?.summary || { total: 0, present: 0, absent: 0, late: 0, leave: 0 };
  const rows = Array.isArray(reportData?.records)
    ? reportData.records
    : Array.isArray(reportData?.data?.records)
      ? reportData.data.records
      : Array.isArray(reportData?.data)
        ? reportData.data
        : Array.isArray(reportData)
          ? reportData
          : [];

  const handleManualMark = async () => {
    if (!targetId) {
      toast.error("Please select a person");
      return;
    }
    setSaving(true);

    let res;
    if (markCategory === "student") {
      const selectedStudent = studentsList.find((s) => (s.id || s._id) === targetId);
      res = await attendanceApi.markBatch({
        classId: selectedStudent?.classId || null,
        date: markDate,
        records: [{ userId: targetId, status: markStatus }],
      });
    } else {
      res = await staffApi.markAttendance({
        staffId: targetId,
        date: markDate,
        status: markStatus,
        checkIn: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      });
    }

    setSaving(false);
    if (!res?.success) {
      toast.error(res?.message || "Could not record attendance");
      return;
    }

    toast.success("Attendance record saved successfully");
    setModalOpen(false);
    setTargetId("");
    void refetch();
  };

  const columns = [
    {
      key: "date",
      header: "Date",
      value: (r) => new Date(r.date).toLocaleDateString(),
      cell: (r) =>
        new Date(r.date).toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
    },
    {
      key: "user",
      header: "Name / GR",
      value: (r) => `${r.userId?.name || "User"} ${r.userId?.grNumber || ""}`,
      cell: (r) => `${r.userId?.name || "User"} (${r.userId?.grNumber || "N/A"})`,
    },
    {
      key: "role",
      header: "Role",
      value: (r) => r.userRole || r.userId?.role || "student",
      cell: (r) => (
        <Badge variant="outline">{(r.userRole || r.userId?.role || "student").toUpperCase()}</Badge>
      ),
    },
    {
      key: "class",
      header: "Class",
      value: (r) => r.classId?.name || "N/A",
      cell: (r) =>
        r.classId?.name ? `${r.classId.name} (${r.classId.grade}-${r.classId.section})` : "N/A",
    },
    {
      key: "status",
      header: "Status",
      value: (r) => r.status,
      cell: (r) => {
        const colorClass =
          r.status === "present"
            ? "bg-success hover:bg-success/90 text-white"
            : r.status === "absent"
              ? "bg-destructive hover:bg-destructive/90 text-white"
              : r.status === "late"
                ? "bg-amber hover:bg-amber/90 text-white"
                : "bg-sky hover:bg-sky/90 text-white";

        return (
          <span className={`px-2 py-0.5 rounded text-xs font-semibold uppercase ${colorClass}`}>
            {r.status}
          </span>
        );
      },
    },
    {
      key: "time",
      header: "Check-in Time",
      value: (r) => r.checkInTime || "N/A",
      cell: (r) => r.checkInTime || "N/A",
    },
  ];

  const handleDispatchAbsenceAlerts = async () => {
    toast.info("WhatsApp Cloud API instant absence notification engine is scheduled for Version 2.0 release.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Reports"
        subtitle="Live daily and historical attendance summaries for students and staff."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              disabled
              className="opacity-70 cursor-not-allowed"
              title="Instant WhatsApp Cloud API alerts scheduled for Version 2.0"
            >
              <MessageSquare className="size-4 mr-2 text-rose" /> WhatsApp Absence Alerts
              <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                v2 Soon
              </span>
            </Button>
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="size-4 mr-2" /> Mark Attendance
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="surface-card p-4 text-center">
          <p className="text-sm text-muted-foreground">Total Scans</p>
          <p className="font-display text-2xl font-bold tabular-nums">{summary.total}</p>
        </div>
        <div className="surface-card border-success/25 p-4 text-center">
          <p className="text-sm text-success font-medium">Present</p>
          <p className="font-display text-2xl font-bold text-success tabular-nums">
            {summary.present}
          </p>
        </div>
        <div className="surface-card border-destructive/25 p-4 text-center">
          <p className="text-sm text-rose font-medium">Absent</p>
          <p className="font-display text-2xl font-bold text-rose tabular-nums">{summary.absent}</p>
        </div>
        <div className="surface-card border-amber/25 p-4 text-center">
          <p className="text-sm text-amber font-medium">Late</p>
          <p className="font-display text-2xl font-bold text-amber tabular-nums">{summary.late}</p>
        </div>
        <div className="surface-card border-sky/25 p-4 text-center">
          <p className="text-sm text-sky font-medium">On Leave</p>
          <p className="font-display text-2xl font-bold text-sky tabular-nums">{summary.leave}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 surface-card p-4 rounded-md border">
        <div className="space-y-1">
          <Label className="text-xs">Date Filter</Label>
          <Input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-44 h-9 text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Role</Label>
          <select
            className="field field-select h-9 w-36 text-xs"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="staff">Staff</option>
            <option value="principal">Principal</option>
          </select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Status</Label>
          <select
            className="field field-select h-9 w-36 text-xs"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="leave">On Leave</option>
          </select>
        </div>

        {(date || role !== "all" || status !== "all") && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDate("");
              setRole("all");
              setStatus("all");
            }}
            className="mt-5 text-xs flex items-center gap-1"
          >
            <RotateCcw className="size-3.5" /> Reset Filters
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r._id || r.id}
        searchPlaceholder="Filter attendance..."
        emptyTitle="No attendance records found"
        emptyDescription="No attendance logged for the selected filters. Click 'Mark Attendance' or scan to add."
      />

      {/* Modal for Manual Attendance Entry */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Mark Attendance Manually"
        description="Select a student or staff member and set their attendance status."
        footer={
          <Button disabled={!targetId || saving} onClick={() => void handleManualMark()}>
            {saving ? "Saving..." : "Save Attendance"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Category</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="radio"
                  name="category"
                  value="student"
                  checked={markCategory === "student"}
                  onChange={() => {
                    setMarkCategory("student");
                    setTargetId("");
                  }}
                />
                Student
              </label>
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="radio"
                  name="category"
                  value="staff"
                  checked={markCategory === "staff"}
                  onChange={() => {
                    setMarkCategory("staff");
                    setTargetId("");
                  }}
                />
                Teacher / Staff
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Select Person *</Label>
            <select
              className="field field-select h-10"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
            >
              <option value="">
                Select {markCategory === "student" ? "Student" : "Teacher / Staff"}
              </option>
              {markCategory === "student"
                ? studentsList.map((s) => (
                    <option key={s.id || s._id} value={s.id || s._id}>
                      {s.name} ({s.grNumber ? `GR: ${s.grNumber}` : s.email})
                    </option>
                  ))
                : staffAndTeachers.map((t) => (
                    <option key={t.id || t._id} value={t.id || t._id}>
                      {t.name} ({t.role?.toUpperCase()} - {t.email})
                    </option>
                  ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>Date</Label>
            <Input type="date" value={markDate} onChange={(e) => setMarkDate(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { st: "present", label: "Present", color: "bg-success text-white" },
                { st: "absent", label: "Absent", color: "bg-destructive text-white" },
                { st: "late", label: "Late", color: "bg-amber text-white" },
                { st: "leave", label: "Leave", color: "bg-sky text-white" },
              ].map(({ st, label, color }) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setMarkStatus(st)}
                  className={`p-2 rounded text-xs font-semibold uppercase transition border ${
                    markStatus === st
                      ? `${color} border-transparent ring-2 ring-primary`
                      : "bg-muted/40 text-foreground hover:bg-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
