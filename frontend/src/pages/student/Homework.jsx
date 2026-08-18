import { useState } from "react";
import { ClipboardList, Send, X, CalendarClock, CheckCircle2, Clock3 } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { homeworkApi } from "@/services/homeworkApi";
import { cn } from "@/lib/utils";

/** Human-friendly due label: Today / Tomorrow / N days left / Overdue. */
function dueLabel(dueDate) {
  if (!dueDate) return { text: "Due soon", tone: "warning" };
  const due = new Date(dueDate);
  if (Number.isNaN(due.getTime())) return { text: "Due soon", tone: "warning" };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(due);
  d.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
  if (diff < 0) return { text: `Overdue by ${Math.abs(diff)}d`, tone: "danger" };
  if (diff === 0) return { text: "Due today", tone: "warning" };
  if (diff === 1) return { text: "Due tomorrow", tone: "warning" };
  if (diff <= 7) return { text: `${diff} days left`, tone: "warning" };
  return { text: `${diff} days left`, tone: "default" };
}

const fmtDue = (d) => {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  } catch {
    return "—";
  }
};

export default function StudentHomework() {
  const { data, loading, refetch } = useFetch(() => homeworkApi.getHomework(), []);
  const [submittingId, setSubmittingId] = useState(null);
  const [submissionText, setSubmissionText] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-2xl" />
        ))}
      </div>
    );

  const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  const handleSubmit = async (id) => {
    if (!submissionText.trim()) return;
    setBusy(true);
    const res = await homeworkApi.submitHomework(id, { submissionText });
    setBusy(false);
    if (res.success) {
      alert("Homework submitted successfully!");
      setSubmittingId(null);
      setSubmissionText("");
      void refetch();
    } else {
      alert(res.message || "Could not submit homework");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Homework"
        subtitle="Assignments from your teachers, with everything due at a glance."
      />

      {items.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No homework pending"
            description="You're all caught up! New assignments from your teachers will show up here."
            icon={<ClipboardList className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((hw) => {
            const due = dueLabel(hw.dueDate);
            const submitted = hw.status === "submitted" || hw.status === "graded";
            return (
              <Card
                key={hw.id || hw._id}
                className="p-5 transition-all duration-200 hover:border-primary/25 hover:shadow-lift"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="primary">{hw.subject}</Badge>
                  <Badge variant={due.tone} dot>
                    {due.text}
                  </Badge>
                  {submitted && (
                    <Badge variant="success">
                      <CheckCircle2 className="size-3" />{" "}
                      {hw.status === "graded" ? "Graded" : "Submitted"}
                    </Badge>
                  )}
                  <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CalendarClock className="size-3.5" /> Due {fmtDue(hw.dueDate)}
                  </span>
                </div>

                <p className="mt-3 font-display text-lg font-semibold">{hw.title}</p>
                {hw.description && (
                  <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                    {hw.description}
                  </p>
                )}

                {submittingId === (hw.id || hw._id) ? (
                  <div className="mt-4 animate-fade-in rounded-xl border border-border bg-muted/30 p-3">
                    <textarea
                      className="field min-h-24 resize-y"
                      placeholder="Type your submission answers..."
                      value={submissionText}
                      onChange={(e) => setSubmissionText(e.target.value)}
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        disabled={busy}
                        onClick={() => void handleSubmit(hw.id || hw._id)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/25 transition-all duration-200 hover:bg-primary/90 active:scale-[0.97] disabled:opacity-50"
                      >
                        <Send className="size-4" /> {busy ? "Submitting…" : "Submit answer"}
                      </button>
                      <button
                        onClick={() => setSubmittingId(null)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium transition-colors hover:bg-muted"
                      >
                        <X className="size-4" /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setSubmittingId(hw.id || hw._id)}
                    disabled={submitted}
                    className={cn(
                      "mt-4 inline-flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-all duration-200",
                      submitted
                        ? "cursor-not-allowed border border-border bg-muted/40 text-muted-foreground"
                        : "bg-primary/10 text-primary hover:bg-primary/20 active:scale-[0.97]",
                    )}
                  >
                    <Clock3 className="size-4" />{" "}
                    {submitted ? "Already submitted" : "Submit homework"}
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
