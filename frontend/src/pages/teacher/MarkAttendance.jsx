import { useState, useEffect } from "react";
import { CheckCircle2, Calendar } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { attendanceApi } from "@/services/attendanceApi";

export default function TeacherMarkAttendance() {
  const { data: classesData, loading: loadingClasses } = useFetch(() => classApi.getClasses(), []);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  const classes = Array.isArray(classesData?.data) ? classesData.data : Array.isArray(classesData) ? classesData : [];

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
    const res = await attendanceApi.markBatch({ classId: selectedClassId, date: selectedDate, records });
    setSaving(false);
    if (res.success) {
      alert("Class attendance saved successfully!");
      // Reload to ensure interface matches persisted records exactly
      void loadRosterAndAttendance(selectedClassId, selectedDate);
    } else {
      alert(res.message || "Failed to save attendance");
    }
  };

  if (loadingClasses) return <Loader />;

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <h1 className="font-display text-xl font-semibold">Mark Class Attendance</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-medium">Select Class</label>
            <select
              className="w-full mt-1 p-2 border rounded-md"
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
            <label className="text-sm font-medium flex items-center gap-1">
              <Calendar className="h-4 w-4" /> Attendance Date
            </label>
            <input
              type="date"
              className="w-full mt-1 p-2 border rounded-md"
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {loadingRoster && <Loader />}

      {students.length > 0 && (
        <Card className="space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <h2 className="font-semibold text-lg">
              Student Roster ({students.length}) — {selectedDate}
            </h2>
            <button
              disabled={saving}
              onClick={() => void handleSave()}
              className="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium flex items-center gap-2 hover:opacity-90 transition"
            >
              <CheckCircle2 className="h-4 w-4" /> {saving ? "Saving..." : "Save Attendance"}
            </button>
          </div>

          <div className="space-y-2">
            {students.map((s) => {
              const studentId = s.id || s._id;
              return (
                <div key={studentId} className="flex items-center justify-between p-3 border rounded-md">
                  <div>
                    <p className="font-semibold text-sm">{s.name}</p>
                    <p className="text-xs text-muted-foreground">GR: {s.grNumber}</p>
                  </div>
                  <div className="flex gap-2">
                    {["present", "absent", "late", "leave"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAttendance((prev) => ({ ...prev, [studentId]: st }))}
                        className={`px-3 py-1 text-xs rounded uppercase font-semibold transition ${
                          attendance[studentId] === st
                            ? st === "present"
                              ? "bg-emerald-600 text-white"
                              : st === "absent"
                              ? "bg-rose-600 text-white"
                              : st === "late"
                              ? "bg-amber-600 text-white"
                              : "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

