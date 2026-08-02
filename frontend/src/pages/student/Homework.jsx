import { useState } from "react";
import { ClipboardList, Paperclip, Upload } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forStudent, submitHomework } from "@/services/homeworkApi";
import { formatDate } from "@/utils/formatters";

const STATUS_VARIANT = { pending: "warning", submitted: "default", graded: "success" };

/** Student homework — list with due dates and mock file submission. */
export default function Homework() {
  const { user } = useAuth();
  const { data: items, loading, refetch } = useFetch(() => forStudent(user.id), [user?.id]);
  const [active, setActive] = useState(null);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!fileName.trim()) return toast.error("Attach a file first");
    setBusy(true);
    const res = await submitHomework(active.id, user.id, fileName);
    setBusy(false);
    if (res.success) {
      toast.success(res.message ?? "Submitted");
      setActive(null);
      setFileName("");
      refetch();
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homework"
        subtitle="Assignments with due dates — submit your work before the deadline."
      />

      {(items ?? []).length === 0 ? (
        <EmptyState
          title="No homework yet"
          description="New assignments will appear here."
          icon={<ClipboardList className="h-8 w-8" />}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(items ?? []).map((hw) => {
            const status = hw.mySubmission?.status ?? "pending";
            const variant = STATUS_VARIANT[status] ?? "muted";
            return (
              <Card key={hw.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-teal-foreground">
                      {hw.subject}
                    </div>
                    <h3 className="font-display text-base font-semibold">{hw.title}</h3>
                  </div>
                  <Badge variant={variant} className="capitalize">
                    {status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{hw.description}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span>Teacher: {hw.teacherName}</span>
                  <span>
                    Due:{" "}
                    <span className="font-medium text-foreground">{formatDate(hw.dueDate)}</span>
                  </span>
                  {hw.mySubmission?.grade && (
                    <span>
                      Grade:{" "}
                      <span className="font-semibold text-success">{hw.mySubmission.grade}</span>
                    </span>
                  )}
                </div>
                {hw.mySubmission?.feedback && (
                  <div className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">Feedback: </span>
                    {hw.mySubmission.feedback}
                  </div>
                )}
                {status !== "graded" && (
                  <button
                    onClick={() => {
                      setActive(hw);
                      setFileName("");
                    }}
                    className="mt-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    <Upload className="h-4 w-4" />
                    {status === "submitted" ? "Re-submit" : "Submit homework"}
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Submit modal */}
      <Modal
        open={!!active}
        onClose={() => setActive(null)}
        title="Submit homework"
        description={active ? `${active.title} — ${active.subject}` : ""}
      >
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 p-6 text-center text-sm">
          <Paperclip className="h-6 w-6 text-primary" />
          <span className="font-medium">{fileName || "Choose a file"}</span>
          <span className="text-xs text-muted-foreground">PDF, DOCX or image (mock upload)</span>
          <input
            type="file"
            className="hidden"
            onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "upload.pdf")}
          />
        </label>
        <div className="mt-4 flex justify-end gap-2">
          <button
            onClick={() => setActive(null)}
            className="rounded-lg border border-input bg-card px-4 py-2 text-sm hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {busy ? "Submitting..." : "Submit"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
