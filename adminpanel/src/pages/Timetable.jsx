import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFetch } from "@/hooks/useFetch";
import { timetableApi } from "@/services/timetableApi";
import { classApi } from "@/services/classApi";
import { teacherApi } from "@/services/teacherApi";

export function Timetable() {
  const { data: timetables, loading, refetch } = useFetch(() => timetableApi.getTimetable(), []);
  const { data: classesData } = useFetch(() => classApi.getClasses(), []);
  const { data: teachersData } = useFetch(() => teacherApi.getTeachers(), []);

  const [modalOpen, setModalOpen] = useState(false);
  const [classId, setClassId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [day, setDay] = useState("Monday");
  const [timeSlot, setTimeSlot] = useState("08:00 AM - 08:45 AM");
  const [subject, setSubject] = useState("");
  const [room, setRoom] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(timetables?.data)
    ? timetables.data
    : Array.isArray(timetables)
      ? timetables
      : [];

  const classesList = Array.isArray(classesData?.data)
    ? classesData.data
    : Array.isArray(classesData)
      ? classesData
      : [];

  const teachersList = Array.isArray(teachersData?.data)
    ? teachersData.data
    : Array.isArray(teachersData)
      ? teachersData
      : [];

  const handleCreate = async () => {
    if (!classId || !teacherId || !subject.trim()) {
      toast.error("Class, Teacher, and Subject are required");
      return;
    }
    setBusy(true);
    try {
      const res = await timetableApi.createPeriod({
        classId,
        teacherId,
        day,
        timeSlot,
        subject: subject.trim(),
        room: room.trim(),
      });
      if (!res.success) {
        toast.error(res.message || "Could not add timetable period");
        return;
      }
      toast.success("Period added to timetable");
      setSubject("");
      setRoom("");
      setModalOpen(false);
      void refetch();
    } catch (err) {
      toast.error(err.message || "An unexpected error occurred while saving period");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this period?")) return;
    try {
      const res = await timetableApi.deletePeriod(id);
      if (res.success) {
        toast.success("Period deleted");
        void refetch();
      } else {
        toast.error(res.message || "Could not delete period");
      }
    } catch (err) {
      toast.error(err.message || "Could not delete period");
    }
  };

  const columns = [
    {
      key: "day",
      header: "Day",
      sortable: true,
      cell: (r) => <span className="font-semibold">{r.day}</span>,
    },
    { key: "timeSlot", header: "Time Slot", cell: (r) => r.timeSlot },
    { key: "class", header: "Class", cell: (r) => r.classId?.name || "N/A" },
    {
      key: "subject",
      header: "Subject",
      cell: (r) => <span className="text-primary font-medium">{r.subject}</span>,
    },
    { key: "teacher", header: "Teacher", cell: (r) => r.teacherId?.name || "N/A" },
    { key: "room", header: "Room", cell: (r) => r.room || "N/A" },
    {
      key: "actions",
      header: "Actions",
      cell: (r) => (
        <Button variant="ghost" size="icon" onClick={() => void handleDelete(r._id || r.id)}>
          <Trash2 className="size-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Class Timetable"
        subtitle="Manage weekly class schedules, subjects, and teacher allocations."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Add Schedule Period
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r._id || r.id}
        searchPlaceholder="Search timetable by subject or day..."
        emptyTitle="No timetable entries"
        emptyDescription="Add period allocations for your classes."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add Timetable Period"
        description="Allocate a teacher, subject, and time slot for a class."
        footer={
          <Button
            disabled={!classId || !teacherId || !subject.trim() || busy}
            onClick={() => void handleCreate()}
          >
            {busy ? "Saving..." : "Save Period"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Class *</Label>
              <select
                className="field field-select h-10"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
              >
                <option value="">Select Class</option>
                {classesList.map((c) => (
                  <option key={c._id || c.id} value={c._id || c.id}>
                    {c.name} {c.section ? `(${c.section})` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Teacher *</Label>
              <select
                className="field field-select h-10"
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
              >
                <option value="">Select Teacher</option>
                {teachersList.map((t) => (
                  <option key={t._id || t.id} value={t._id || t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Day *</Label>
              <select
                className="field field-select h-10"
                value={day}
                onChange={(e) => setDay(e.target.value)}
              >
                {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Time Slot *</Label>
              <Input
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="08:00 AM - 08:45 AM"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Subject *</Label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Mathematics"
              />
            </div>
            <div className="space-y-2">
              <Label>Room No.</Label>
              <Input
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. Room 101"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
