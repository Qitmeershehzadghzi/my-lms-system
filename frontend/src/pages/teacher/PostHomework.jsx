import { useState } from "react";
import { ClipboardList, Send } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { Skeleton } from "@/components/common/Loader";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { homeworkApi } from "@/services/homeworkApi";

export default function TeacherPostHomework() {
  const { data: classesData, loading } = useFetch(() => classApi.getClasses(), []);
  const [classId, setClassId] = useState("");
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);

  const classes = Array.isArray(classesData)
    ? classesData
    : Array.isArray(classesData?.data)
      ? classesData.data
      : [];

  const handlePost = async (e) => {
    e.preventDefault();
    if (!classId || !subject.trim() || !title.trim() || !dueDate) {
      toast.error("Please fill all required fields");
      return;
    }
    setBusy(true);
    const res = await homeworkApi.createHomework({
      classId,
      subject: subject.trim(),
      title: title.trim(),
      description: description.trim(),
      dueDate,
    });
    setBusy(false);
    if (res.success) {
      toast.success("Homework posted successfully!");
      setTitle("");
      setDescription("");
      setDueDate("");
    } else {
      toast.error(res.message || "Failed to post homework");
    }
  };

  if (loading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-96 w-full max-w-2xl rounded-2xl" />
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHeader title="Post Homework" subtitle="Send a new assignment to a class." />

      <Card className="mx-auto w-full max-w-2xl p-6">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet text-white shadow-md shadow-primary/25">
            <ClipboardList className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold">New assignment</h2>
        </div>

        <form onSubmit={handlePost} className="mt-5 space-y-4">
          <div>
            <label className="field-label">Select class *</label>
            <select
              className="field field-select"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name} ({c.grade}-{c.section || "A"})
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">Subject *</label>
              <input
                className="field"
                placeholder="e.g. Mathematics"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Due date *</label>
              <input
                type="date"
                className="field"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="field-label">Assignment title *</label>
            <input
              className="field"
              placeholder="e.g. Exercise 4.2 Questions 1-5"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label">Instructions / description</label>
            <textarea
              className="field min-h-28 resize-y"
              placeholder="Detail the assignment instructions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button
            disabled={busy}
            type="submit"
            className="shine flex h-11 w-full items-center justify-center gap-2 rounded-xl gradient-brand text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
          >
            <Send className="size-4" />
            {busy ? "Posting…" : "Post homework"}
          </button>
        </form>
      </Card>
    </div>
  );
}
