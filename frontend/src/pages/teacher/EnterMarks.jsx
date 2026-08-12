import { useState } from "react";
import { Award } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { examApi } from "@/services/examApi";

export default function TeacherEnterMarks() {
  const { data: examsData } = useFetch(() => examApi.getExams(), []);
  const { data: classesData } = useFetch(() => classApi.getClasses(), []);

  const [examId, setExamId] = useState("");
  const [classId, setClassId] = useState("");
  const [subject, setSubject] = useState("");
  const [students, setStudents] = useState([]);
  const [marksMap, setMarksMap] = useState({});
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);

  const exams = Array.isArray(examsData?.data) ? examsData.data : [];
  const classes = Array.isArray(classesData?.data) ? classesData.data : [];

  const handleClassSelect = async (cId) => {
    setClassId(cId);
    if (!cId) {
      setStudents([]);
      return;
    }
    setLoadingStudents(true);
    const res = await classApi.getRoster(cId);
    setLoadingStudents(false);
    if (res.success) {
      const list = Array.isArray(res.data) ? res.data : [];
      setStudents(list);
      const map = {};
      list.forEach((s) => {
        map[s.id || s._id] = { marksObtained: 0, maxMarks: 100 };
      });
      setMarksMap(map);
    }
  };

  const handleSaveMarks = async () => {
    if (!examId || !classId || !subject.trim() || students.length === 0) {
      alert("Exam, Class, and Subject are required");
      return;
    }
    setSaving(true);
    const results = Object.entries(marksMap).map(([studentId, data]) => ({
      studentId,
      marksObtained: Number(data.marksObtained),
      maxMarks: Number(data.maxMarks),
    }));

    const res = await examApi.enterResults({ examId, classId, subject: subject.trim(), results });
    setSaving(false);
    if (res.success) {
      alert("Exam marks saved successfully!");
    } else {
      alert(res.message || "Failed to save marks");
    }
  };

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <h1 className="font-display text-xl font-semibold flex items-center gap-2">
          <Award className="h-5 w-5 text-primary" /> Enter Exam Marks
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold">Exam Term</label>
            <select className="w-full mt-1 p-2 border rounded" value={examId} onChange={(e) => setExamId(e.target.value)}>
              <option value="">Select Exam</option>
              {exams.map((ex) => (
                <option key={ex.id || ex._id} value={ex.id || ex._id}>{ex.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Class</label>
            <select className="w-full mt-1 p-2 border rounded" value={classId} onChange={(e) => void handleClassSelect(e.target.value)}>
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Subject</label>
            <input
              className="w-full mt-1 p-2 border rounded"
              placeholder="e.g. Mathematics"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {loadingStudents && <Loader />}

      {students.length > 0 && (
        <Card className="space-y-4">
          <div className="flex justify-between items-center border-b pb-3">
            <h2 className="font-semibold text-lg">Student Marks Entry</h2>
            <button
              disabled={saving}
              onClick={() => void handleSaveMarks()}
              className="px-4 py-2 bg-primary text-white rounded text-sm font-medium"
            >
              {saving ? "Saving..." : "Save Marks"}
            </button>
          </div>

          <div className="space-y-3">
            {students.map((s) => (
              <div key={s.id || s._id} className="flex items-center justify-between p-3 border rounded">
                <div>
                  <p className="font-semibold text-sm">{s.name}</p>
                  <p className="text-xs text-muted-foreground">GR: {s.grNumber}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    className="w-20 p-1 border rounded text-center text-sm font-bold"
                    value={marksMap[s.id || s._id]?.marksObtained || 0}
                    onChange={(e) =>
                      setMarksMap((prev) => ({
                        ...prev,
                        [s.id || s._id]: { ...prev[s.id || s._id], marksObtained: e.target.value },
                      }))
                    }
                  />
                  <span className="text-sm font-medium">/ 100</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
