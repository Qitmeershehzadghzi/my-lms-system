import { useState } from "react";
import { BookOpen, UploadCloud, Trash2, FileText, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { FileTypeIcon, fileTypeOf } from "@/components/common/FileTypeIcon";
import { useFetch } from "@/hooks/useFetch";
import { contentApi } from "@/services/contentApi";
import { cn } from "@/lib/utils";

const SUBJECT_CHIPS = [
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "Urdu",
  "Islamiat",
  "Computer",
];

const fmtDate = (d) => {
  if (!d) return "Recently";
  try {
    return new Date(d).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
};

export default function TeacherUploadContent() {
  const { data, loading, refetch } = useFetch(() => contentApi.getContent(), []);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const materials = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title.trim() || !fileUrl.trim()) {
      alert("Title and File URL are required");
      return;
    }
    setBusy(true);
    const res = await contentApi.uploadContent({
      title: title.trim(),
      subject: subject.trim(),
      fileUrl: fileUrl.trim(),
      description: description.trim(),
      targetRole: "students",
    });
    setBusy(false);
    if (res.success) {
      alert("Study material uploaded!");
      setTitle("");
      setSubject("");
      setFileUrl("");
      setDescription("");
      void refetch();
    } else {
      alert(res.message || "Failed to upload content");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this material?")) return;
    setDeletingId(id);
    const res = await contentApi.deleteContent(id);
    setDeletingId(null);
    if (res.success) {
      void refetch();
    } else {
      alert(res.message || "Could not delete material");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Content"
        subtitle="Share notes, books and study material with your students."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Upload form */}
        <Card className="h-fit lg:col-span-2">
          <div className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet text-white shadow-md shadow-primary/25">
              <UploadCloud className="size-4" />
            </span>
            <h2 className="font-display text-lg font-semibold">Add study material</h2>
          </div>

          <form onSubmit={handleUpload} className="mt-5 space-y-4">
            <div>
              <label className="field-label">Title *</label>
              <input
                className="field"
                placeholder="e.g. Chapter 1 Summary PDF"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Subject</label>
              <input
                className="field"
                placeholder="e.g. Chemistry"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SUBJECT_CHIPS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSubject(s)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-200",
                      subject === s
                        ? "border-primary/30 bg-primary-soft text-primary"
                        : "border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="field-label">File URL *</label>
              <input
                className="field"
                placeholder="https://res.cloudinary.com/..."
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
              />
              <span className="field-hint">
                Link to a PDF, document, image or video hosted online.
              </span>
            </div>

            <div>
              <label className="field-label">Description</label>
              <textarea
                className="field min-h-20 resize-y"
                placeholder="Brief note about the file..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <button
              disabled={busy}
              type="submit"
              className="shine flex h-11 w-full items-center justify-center gap-2 rounded-xl gradient-brand text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
            >
              <UploadCloud className="size-4" />
              {busy ? "Uploading…" : "Upload material"}
            </button>
          </form>
        </Card>

        {/* Materials library */}
        <div className="lg:col-span-3">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <BookOpen className="size-4" />
            </span>
            <h2 className="font-display text-lg font-semibold">My materials library</h2>
            <Badge variant="muted" className="ml-auto">
              {materials.length} shared
            </Badge>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-24 w-full rounded-2xl" />
              ))}
            </div>
          ) : materials.length === 0 ? (
            <Card className="p-0">
              <EmptyState
                title="Nothing shared yet"
                description="Materials you upload will be listed here so you can see, at a glance, what your students can access."
                icon={<FileText className="size-6" />}
              />
            </Card>
          ) : (
            <div className="space-y-3">
              {materials.map((item) => {
                const { label: typeLabel } = fileTypeOf(item.fileUrl, item.title);
                return (
                  <Card
                    key={item.id || item._id}
                    className="group flex items-center gap-4 p-4 transition-all duration-200 hover:border-primary/25 hover:shadow-lift"
                  >
                    <FileTypeIcon
                      url={item.fileUrl}
                      title={item.title}
                      className="size-12"
                      size="size-6"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-semibold">{item.title}</p>
                        {item.subject && <Badge variant="teal">{item.subject}</Badge>}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                        {item.description || "Study material for students"}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="capitalize">{typeLabel}</span>
                        <span>Uploaded {fmtDate(item.createdAt || item.uploadedAt)}</span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <a
                        href={item.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center rounded-lg bg-primary/10 px-3 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                      >
                        Open file
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id || item._id)}
                        disabled={deletingId === (item.id || item._id)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-rose transition-colors hover:bg-rose-soft disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />{" "}
                        {deletingId === (item.id || item._id) ? "Deleting…" : "Delete"}
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-primary-soft/40 p-3 text-xs text-primary">
            <Sparkles className="mt-0.5 size-4 shrink-0" />
            <span>
              Students see uploaded material in <strong>Class Content</strong> — grouped by subject,
              searchable and light on data.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
