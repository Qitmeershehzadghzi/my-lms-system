import { useState } from "react";
import { ListChecks, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forTeacher, submissionsFor, gradeSubmission } from "@/services/homeworkApi";
import { initials, formatDate } from "@/utils/formatters";

const STATUS_VARIANT = { pending: "warning", submitted: "default", graded: "success" };

/** Teacher grading — pick an assignment, review submissions, grade with feedback. */
export default function GradeHomework() {
  const { user } = useAuth();
  const { data: items, loading, refetch } = useFetch(() => forTeacher(user.id), [user?.id]);
  const [selectedId, setSelectedId] = useState(null);
  const [subs, setSubs] = useState([]);
  const [subsLoading, setSubsLoading] = useState(false);
  const [grading, setGrading] = useState(null); // submission being graded
  const [grade, setGrade] = useState("B+");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  const openAssignment = async (id) => {
    setSelectedId(id);
    setSubsLoading(true);
    const res = await submissionsFor(id);
    setSubs(res.data ?? []);
    setSubsLoading(false);
  };

  const saveGrade = async () => {
    if (!grading) return;
    setBusy(true);
    const res = await gradeSubmission(selectedId, grading.studentId, grade, feedback);
    setBusy(false);
    if (res.success) {
      toast.success(res.message ?? "Grade saved");
      setGrading(null);
      setFeedback("");
      openAssignment(selectedId);
      refetch();
    }
  };

  if (loading) return <Loader />;

  const selected = (items ?? []).find((h) => h.id === selectedId) ?? null;
  const counts = (list) => ({
    pending: list.filter((s) => s.status === "pending").length,
    submitted: list.filter((s) => s.status === "submitted").length,
    graded: list.filter((s) => s.status === "graded").length,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Grade Homework"
        subtitle="Review submissions and provide grades with feedback."
      />

      {(items ?? []).length === 0 ? (
        <EmptyState title="No homework posted yet" icon={<ListChecks className="h-6 w-6" />} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(items ?? []).map((hw) => {
            const c = counts(hw.submissions);
            return (
              <Card key={hw.id} className="flex flex-col gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-teal-foreground">
                    {hw.subject}
                  </div>
                  <h3 className="font-display text-base font-semibold">{hw.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {hw.className} · Due {formatDate(hw.dueDate)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="warning">{c.pending} pending</Badge>
                  <Badge variant="default">{c.submitted} submitted</Badge>
                  <Badge variant="success">{c.graded} graded</Badge>
                </div>
                <button
                  onClick={() => openAssignment(hw.id)}
                  className="mt-auto rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Review submissions
                </button>
              </Card>
            );
          })}
        </div>
      )}

      {/* Submissions modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected ? `Submissions — ${selected.title}` : ""}
        description={selected ? `${selected.className} · ${selected.subject}` : ""}
        className="max-h-[85vh] overflow-y-auto"
      >
        {subsLoading ? (
          <Loader />
        ) : (
          <div className="space-y-2">
            {subs.map((s) => (
              <div
                key={s.studentId}
                className="flex items-center gap-3 rounded-lg border border-border p-3"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full gradient-primary text-sm font-semibold text-primary-foreground">
                  {initials(s.studentName)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{s.studentName}</div>
                  <div className="truncate text-xs text-muted-foreground">{s.rollNo}</div>
                </div>
                <Badge variant={STATUS_VARIANT[s.status] ?? "muted"} className="capitalize">
                  {s.status}
                </Badge>
                {s.status === "graded" ? (
                  <Badge variant="success">{s.grade}</Badge>
                ) : s.status === "submitted" ? (
                  <button
                    onClick={() => {
                      setGrading(s);
                      setGrade("B+");
                      setFeedback("");
                    }}
                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Grade
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setGrading(s);
                      setGrade("B+");
                      setFeedback("");
                    }}
                    className="rounded-lg border border-input px-3 py-1.5 text-xs font-medium hover:bg-muted"
                  >
                    Grade
                  </button>
                )}
              </div>
            ))}
            {subs.length === 0 && <EmptyState title="No submissions" />}
          </div>
        )}
      </Modal>

      {/* Grading modal */}
      <Modal
        open={!!grading}
        onClose={() => setGrading(null)}
        title={`Grade — ${grading?.studentName ?? ""}`}
        description="Assign a letter grade and optional feedback."
      >
        <div className="space-y-4">
          <label className="block text-sm">
            <div className="mb-1 font-medium">Grade</div>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            >
              {["A+", "A", "B+", "B", "C", "D", "F"].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <div className="mb-1 font-medium">Feedback</div>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
              placeholder="Optional note for the student"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              onClick={() => setGrading(null)}
              className="rounded-lg border border-input bg-card px-4 py-2 text-sm hover:bg-muted"
            >
              Cancel
            </button>
            <button
              onClick={saveGrade}
              disabled={busy}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" /> {busy ? "Saving..." : "Save grade"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
