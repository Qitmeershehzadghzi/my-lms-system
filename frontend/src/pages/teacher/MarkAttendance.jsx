import { useState } from "react";
import { CheckCircle2, Calendar, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { attendanceApi } from "@/services/attendanceApi";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS = [
  {
    st: "present",
    label: "Present",
    active: "bg-success text-white border-success shadow-sm",
    dot: "bg-success",
  },
  {
    st: "absent",
    label: "Absent",
    active: "bg-rose text-white border-rose shadow-sm",
    dot: "bg-rose",
  },
  {
    st: "late",
    label: "Late",
    active: "bg-amber text-white border-amber shadow-sm",
    dot: "bg-amber",
  },
  { st: "leave", label: "Leave", active: "bg-sky text-white border-sky shadow-sm", dot: "bg-sky" },
];

export default function TeacherMarkAttendance() {
  const { data: classesData, loading: loadingClasses } = useFetch(() => classApi.getClasses(), []);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  const classes = Array.isArray(classesData)
    ? classesData
    : Array.isArray(classesData?.data)
      ? classesData.data
      : [];

  const loadRosterAndAttendance = async (classId, date) => {
    if (!classId) {
      setStudents([]);
      setAttendance({});
      return;
    }
    setLoadingRoster(true);
    const [rosterRes, attRes] = await Promise.all([
      classApi.getRoster(classId),
      attendanceApi.getClassAttendance(classId, date),
    ]);
    setLoadingRoster(false);
    if (rosterRes.success) {
      const list = Array.isArray(rosterRes.data) ? rosterRes.data : [];
      setStudents(list);

      const saved = {};
      const records = Array.isArray(attRes?.data) ? attRes.data : [];
      records.forEach((r) => {
        const uid = r.userId?.id || r.userId?._id || r.userId;
        if (uid) saved[String(uid)] = r.status;
      });

      const initialMap = {};
      list.forEach((s) => {
        const key = s.id || s._id;
        initialMap[key] = saved[String(key)] || "present";
      });
      setAttendance(initialMap);
    }
  };

  const handleClassChange = (classId) => {
    setSelectedClassId(classId);
    void loadRosterAndAttendance(classId, selectedDate);
  };

  const handleDateChange = (dateVal) => {
    setSelectedDate(dateVal);
    if (selectedClassId) {
      void loadRosterAndAttendance(selectedClassId, dateVal);
    }
  };

  const handleSave = async () => {
    if (!selectedClassId || students.length === 0) return;
    setSaving(true);
    const records = Object.entries(attendance).map(([userId, status]) => ({ userId, status }));
    const res = await attendanceApi.markBatch({
      classId: selectedClassId,
      date: selectedDate,
      records,
    });
    setSaving(false);
    if (res.success) {
      toast.success("Class attendance saved successfully!");
      // Reload to ensure interface matches persisted records exactly
      void loadRosterAndAttendance(selectedClassId, selectedDate);
    } else {
      toast.error(res.message || "Failed to save attendance");
    }
  };

  if (loadingClasses)
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );

  const presentCount = Object.values(attendance).filter(
    (s) => s === "present" || s === "late",
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader title="Mark Attendance" subtitle="Take the daily roll for a class." />

      <Card className="space-y-4 p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet text-white shadow-md shadow-primary/25">
            <Users className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold">Attendance setup</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="field-label">Select class</label>
            <select
              className="field field-select"
              value={selectedClassId}
              onChange={(e) => handleClassChange(e.target.value)}
            >
              <option value="">Select a class</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name} ({c.grade}-{c.section})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label flex items-center gap-1.5">
              <Calendar className="size-4 text-primary" /> Attendance date
            </label>
            <input
              type="date"
              className="field"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {loadingRoster && (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {students.length > 0 && !loadingRoster && (
        <Card className="space-y-4 p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Student roster ({students.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                {selectedDate} · {presentCount} marked present/late
              </p>
            </div>
            <button
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-200 hover:bg-primary/90 active:scale-[0.97] disabled:opacity-50"
            >
              <CheckCircle2 className="size-4" /> {saving ? "Saving…" : "Save attendance"}
            </button>
          </div>

          <div className="space-y-2 px-5 pb-5">
            {students.map((s) => {
              const studentId = s.id || s._id;
              const current = attendance[studentId] || "present";
              return (
                <div
                  key={studentId}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-3 transition-colors hover:border-primary/25 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{s.name}</p>
                    <p className="text-xs text-muted-foreground">GR: {s.grNumber}</p>
                  </div>
                  <div className="grid shrink-0 grid-cols-4 gap-1.5">
                    {STATUS_OPTIONS.map(({ st, label, active }) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAttendance((prev) => ({ ...prev, [studentId]: st }))}
                        className={cn(
                          "h-9 rounded-lg border px-2.5 text-[11px] font-semibold uppercase tracking-wide transition-all duration-150 active:scale-[0.96]",
                          current === st
                            ? active
                            : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/20 px-5 py-3">
            {STATUS_OPTIONS.map(({ st, label, dot }) => (
              <Badge key={st} variant="muted">
                <span className={cn("size-1.5 rounded-full", dot)} />
                {label}: {Object.values(attendance).filter((v) => v === st).length}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {!loadingRoster && selectedClassId && students.length === 0 && (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          No students found in this class yet.
        </Card>
      )}
    </div>
  );
}
