import { useMemo, useState } from "react";
import { Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { forTeacher as timetableForTeacher } from "@/services/timetableApi";
import { postHomework } from "@/services/homeworkApi";
import { dateOffsetDays } from "@/utils/dateHelpers";

/** Teacher homework creation form with due date and attachment. */
export default function PostHomework() {
  const { user } = useAuth();
  const { data: classes } = useFetch(() => classesForTeacher(user.id), [user?.id]);
  const { data: timetable } = useFetch(() => timetableForTeacher(user.id), [user?.id]);
  const subjects = useMemo(
    () => [...new Set((timetable ?? []).map((r) => r.subject))],
    [timetable],
  );
  const [form, setForm] = useState({
    classId: "",
    subject: user?.subject ?? "",
    title: "",
    description: "",
    dueDate: dateOffsetDays(7),
    attachment: "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.classId || !form.title || !form.dueDate) {
      return toast.error("Class, title and due date are required");
    }
    setBusy(true);
    const res = await postHomework({
      classId: form.classId,
      subject: form.subject || "General",
      teacherId: user.id,
      title: form.title,
      description: form.description || "—",
      dueDate: form.dueDate,
      attachment: form.attachment || `${form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`,
    });
    setBusy(false);
    if (res.success) {
      toast.success(res.message ?? "Homework posted");
      setForm({ ...form, title: "", description: "", attachment: "" });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Post Homework"
        subtitle="Create an assignment with a due date and attachment."
      />

      <Card className="max-w-2xl">
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm sm:col-span-2">
            <div className="mb-1 font-medium">Class</div>
            <select
              value={form.classId}
              onChange={(e) => setForm({ ...form, classId: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            >
              <option value="">Select a class</option>
              {(classes ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm sm:col-span-2">
            <div className="mb-1 font-medium">Subject</div>
            <select
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            >
              <option value="">General</option>
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm sm:col-span-2">
            <div className="mb-1 font-medium">Title</div>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
              placeholder="e.g. Worksheet on Quadratic Equations"
            />
          </label>

          <label className="text-sm sm:col-span-2">
            <div className="mb-1 font-medium">Description</div>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
              placeholder="Instructions for students"
            />
          </label>

          <label className="text-sm">
            <div className="mb-1 font-medium">Due date</div>
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            />
          </label>

          <label className="text-sm">
            <div className="mb-1 font-medium">Attachment</div>
            <input
              value={form.attachment}
              onChange={(e) => setForm({ ...form, attachment: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
              placeholder="file-name.pdf"
            />
          </label>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 p-4 text-center text-sm sm:col-span-2">
            <Paperclip className="h-5 w-5 text-primary" />
            <span className="text-xs text-muted-foreground">
              Attach a file (mock — enter a filename above)
            </span>
            <input
              type="file"
              className="hidden"
              onChange={() => toast.info("File attached (mock)")}
            />
          </label>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? "Posting..." : "Post homework"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
