import { useState } from "react";
import { BookMarked, Plus } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Modal } from "@/components/common/Modal";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { forTeacher, create } from "@/services/lessonPlanApi";
import { dateOffsetDays } from "@/utils/dateHelpers";
import { formatDate } from "@/utils/formatters";

/** Teacher lesson plans — list weekly plans and create new ones. */
export default function LessonPlans() {
  const { user } = useAuth();
  const { data: plans, loading, refetch } = useFetch(() => forTeacher(user.id), [user?.id]);
  const { data: classes } = useFetch(() => classesForTeacher(user.id), [user?.id]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    classId: "",
    title: "",
    weekOf: dateOffsetDays(0),
    objectives: "",
    activities: "",
    resources: "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.classId || !form.title) return toast.error("Class and title are required");
    setBusy(true);
    const res = await create({
      teacherId: user.id,
      classId: form.classId,
      subject: user.subject,
      title: form.title,
      weekOf: form.weekOf,
      objectives: form.objectives || "—",
      activities: form.activities || "—",
      resources: form.resources || "—",
    });
    setBusy(false);
    if (res.success) {
      toast.success(res.message ?? "Lesson plan created");
      setOpen(false);
      setForm({
        classId: "",
        title: "",
        weekOf: dateOffsetDays(0),
        objectives: "",
        activities: "",
        resources: "",
      });
      refetch();
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lesson Plans"
        subtitle="Your weekly lesson plans, organised by week."
        actions={
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> New plan
          </button>
        }
      />

      {(plans ?? []).length === 0 ? (
        <EmptyState title="No lesson plans yet" icon={<BookMarked className="h-8 w-8" />} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(plans ?? []).map((p) => (
            <Card key={p.id} className="flex flex-col gap-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-teal-foreground">
                {p.subject} · Week of {formatDate(p.weekOf)}
              </div>
              <h3 className="font-display text-base font-semibold">{p.title}</h3>
              <p className="text-xs text-muted-foreground">{p.className}</p>
              <div className="mt-auto space-y-1.5 text-xs text-muted-foreground">
                <div>
                  <span className="font-medium text-foreground">Objectives: </span>
                  {p.objectives}
                </div>
                <div>
                  <span className="font-medium text-foreground">Activities: </span>
                  {p.activities}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New lesson plan"
        description={`Subject: ${user?.subject}`}
      >
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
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
          <label className="block text-sm">
            <div className="mb-1 font-medium">Title</div>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
              placeholder="e.g. Week 9 — Linear Equations"
            />
          </label>
          <label className="block text-sm">
            <div className="mb-1 font-medium">Week of</div>
            <input
              type="date"
              value={form.weekOf}
              onChange={(e) => setForm({ ...form, weekOf: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <div className="mb-1 font-medium">Objectives</div>
            <textarea
              value={form.objectives}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <div className="mb-1 font-medium">Activities</div>
            <textarea
              value={form.activities}
              onChange={(e) => setForm({ ...form, activities: e.target.value })}
              rows={2}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-input bg-card px-4 py-2 text-sm hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? "Creating..." : "Create plan"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
