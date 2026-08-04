import { useMemo, useState } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { listExams, forClass, saveMarks } from "@/services/examApi";
import { studentsInClass } from "@/services/studentApi";
import { gradeForPercentage } from "@/utils/constants";

/** Teacher marks entry — pick exam + class, edit marks per subject, save. */
export default function EnterMarks() {
  const { user } = useAuth();
  const { data: classes, loading } = useFetch(() => classesForTeacher(user.id), [user?.id]);
  const { data: exams } = useFetch(() => listExams(), []);
  const [examId, setExamId] = useState("");
  const { data: roster = [] } = useFetch(() => classId ? studentsInClass(classId) : Promise.resolve({ success: true, data: [] }), [classId]);
  const [classId, setClassId] = useState("");
  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = async () => {
    if (!examId || !classId) return;
    setLoaded(false);
    const res = await forClass(classId, examId);
    const map = {};
    (res.data ?? []).forEach((r) => {
      map[`${r.studentId}:${r.subject}`] = r.marks;
    });
    setMarks(map);
    setLoaded(true);
  };

  // Subjects the teacher grades in this class (their own subject).
  const subjectList = useMemo(
    () => (classId ? [user?.subject].filter(Boolean) : []),
    [classId, user?.subject],
  );

  const save = async () => {
    if (!examId || !classId) return toast.error("Select an exam and class");
    const entries = Object.entries(marks)
      .filter(([, v]) => v !== "" && v != null)
      .map(([key, value]) => {
        const [studentId, subject] = key.split(":");
        return {
          examId,
          studentId,
          classId,
          subject,
          teacherId: user.id,
          marks: Number(value),
          maxMarks: 100,
        };
      });
    if (entries.length === 0) return toast.error("Enter at least one mark");
    setSaving(true);
    const res = await saveMarks(entries);
    setSaving(false);
    if (res.success) toast.success(res.message ?? "Marks saved");
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader title="Enter Marks" subtitle="Record exam marks per class and subject." />

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="rounded-lg border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="">Select exam</option>
            {(exams ?? []).map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setMarks({});
            }}
            className="rounded-lg border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="">Select class</option>
            {(classes ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            onClick={load}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Load
          </button>
        </div>
      </Card>

      {classId && examId && (
        <Card className="p-0">
          {!loaded ? (
            <Loader />
          ) : roster.length === 0 ? (
            <EmptyState title="No students" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/60 text-left">
                    <th className="px-4 py-3 font-medium text-muted-foreground">Student</th>
                    {subjectList.map((s) => (
                      <th key={s} className="px-4 py-3 font-medium text-muted-foreground">
                        {s} /100
                      </th>
                    ))}
                    <th className="px-4 py-3 font-medium text-muted-foreground">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {roster.map((s) => {
                    const entered = subjectList.map((subj) => marks[`${s.id}:${subj}`]);
                    const pct = entered.length
                      ? Math.round(
                          entered.reduce((a, v) => a + (Number(v) || 0), 0) / entered.length,
                        )
                      : null;
                    return (
                      <tr key={s.id} className="border-b border-border/70 last:border-0">
                        <td className="px-4 py-2">
                          <div className="font-medium">{s.name}</div>
                          <div className="text-xs text-muted-foreground">{s.rollNo}</div>
                        </td>
                        {subjectList.map((subj) => (
                          <td key={subj} className="px-4 py-2">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={marks[`${s.id}:${subj}`] ?? ""}
                              onChange={(e) =>
                                setMarks((m) => ({ ...m, [`${s.id}:${subj}`]: e.target.value }))
                              }
                              className="w-20 rounded-lg border border-input bg-card px-2 py-1.5 text-sm"
                            />
                          </td>
                        ))}
                        <td className="px-4 py-2">{pct != null ? gradeForPercentage(pct) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="border-t border-border p-4 text-right">
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save marks"}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}
