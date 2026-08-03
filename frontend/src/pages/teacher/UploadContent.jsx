import { useMemo, useState } from "react";
import { Upload as UploadIcon } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { forTeacher as timetableForTeacher } from "@/services/timetableApi";
import { upload } from "@/services/contentApi";

/** Teacher upload form — share notes/books/past papers with a class. */
export default function UploadContent() {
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
    type: "notes",
    description: "",
    fileType: "pdf",
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.classId || !form.title) return toast.error("Class and title are required");
    setBusy(true);
    const res = await upload({
      classId: form.classId,
      subject: form.subject || "General",
      title: form.title,
      type: form.type,
      description: form.description || "—",
      fileType: form.fileType,
      uploadedBy: user.id,
      sizeKb: Math.round(200 + Math.random() * 3000),
    });
    setBusy(false);
    if (res.success) {
      toast.success(res.message ?? "Uploaded");
      setForm({ ...form, title: "", description: "" });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Content"
        subtitle="Share notes, books or past papers with your classes."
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
              placeholder="e.g. Algebra — Chapter 4 Notes"
            />
          </label>

          <label className="text-sm">
            <div className="mb-1 font-medium">Type</div>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            >
              <option value="notes">Notes</option>
              <option value="book">Book</option>
              <option value="paper">Past Paper</option>
            </select>
          </label>

          <label className="text-sm">
            <div className="mb-1 font-medium">File format</div>
            <select
              value={form.fileType}
              onChange={(e) => setForm({ ...form, fileType: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            >
              <option value="pdf">PDF</option>
              <option value="docx">DOCX</option>
              <option value="image">Image</option>
            </select>
          </label>

          <label className="text-sm sm:col-span-2">
            <div className="mb-1 font-medium">Description</div>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
              placeholder="Brief description for students"
            />
          </label>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 p-6 text-center text-sm sm:col-span-2">
            <UploadIcon className="h-6 w-6 text-primary" />
            <span className="font-medium">Choose file</span>
            <span className="text-xs text-muted-foreground">Any file up to 20 MB (mock)</span>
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
              {busy ? "Uploading..." : "Upload"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
