import { useState } from "react";
import { Award, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { Skeleton } from "@/components/common/Loader";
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

  const exams = Array.isArray(examsData)
    ? examsData
    : Array.isArray(examsData?.data)
      ? examsData.data
      : [];
  const classes = Array.isArray(classesData)
    ? classesData
    : Array.isArray(classesData?.data)
      ? classesData.data
      : [];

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
      toast.error("Exam, Class, and Subject are required");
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
      toast.success("Exam marks saved successfully!");
    } else {
      toast.error(res.message || "Failed to save marks");
    }
  };

  if (loadingStudents)
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-2xl" />
        ))}
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHeader title="Enter Marks" subtitle="Record exam results for a class." />

      <Card className="space-y-4 p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet text-white shadow-md shadow-primary/25">
            <Award className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold">Marks entry setup</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="field-label">Exam term</label>
            <select
              className="field field-select"
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
            >
              <option value="">Select exam</option>
              {exams.map((ex) => (
                <option key={ex.id || ex._id} value={ex.id || ex._id}>
                  {ex.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Class</label>
            <select
              className="field field-select"
              value={classId}
              onChange={(e) => void handleClassSelect(e.target.value)}
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name} ({c.grade}-{c.section || "A"})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Subject</label>
            <input
              className="field"
              placeholder="e.g. Mathematics"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {students.length > 0 && (
        <Card className="space-y-4 p-0">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Marks entry ({students.length} students)
              </h2>
              <p className="text-xs text-muted-foreground">
                Out of 100 by default — adjust per student as needed.
              </p>
            </div>
            <button
              disabled={saving}
              onClick={() => void handleSaveMarks()}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-200 hover:bg-primary/90 active:scale-[0.97] disabled:opacity-50"
            >
              <Save className="size-4" /> {saving ? "Saving…" : "Save marks"}
            </button>
          </div>

          <div className="space-y-2 px-5 pb-5">
            {students.map((s) => (
              <div
                key={s.id || s._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3 transition-colors hover:border-primary/25"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{s.name}</p>
                  <p className="text-xs text-muted-foreground">GR: {s.grNumber}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    className="field h-10 w-20 text-center font-bold tabular-nums"
                    value={marksMap[s.id || s._id]?.marksObtained || 0}
                    onChange={(e) =>
                      setMarksMap((prev) => ({
                        ...prev,
                        [s.id || s._id]: { ...prev[s.id || s._id], marksObtained: e.target.value },
                      }))
                    }
                  />
                  <span className="text-sm font-medium text-muted-foreground">/ 100</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
