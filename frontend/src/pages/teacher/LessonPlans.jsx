import { useState } from "react";
import { BookOpen, Save, CalendarRange } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { lessonPlanApi } from "@/services/lessonPlanApi";

export default function TeacherLessonPlans() {
  const { data: plansData, loading, refetch } = useFetch(() => lessonPlanApi.getLessonPlans(), []);
  const { data: classesData } = useFetch(() => classApi.getClasses(), []);

  const [classId, setClassId] = useState("");
  const [subject, setSubject] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [weekNumber, setWeekNumber] = useState("1");
  const [busy, setBusy] = useState(false);

  const plans = Array.isArray(plansData)
    ? plansData
    : Array.isArray(plansData?.data)
      ? plansData.data
      : [];
  const classes = Array.isArray(classesData)
    ? classesData
    : Array.isArray(classesData?.data)
      ? classesData.data
      : [];

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!classId || !subject.trim() || !title.trim() || !description.trim()) {
      toast.error("Please fill all required fields");
      return;
    }
    setBusy(true);
    const res = await lessonPlanApi.createLessonPlan({
      classId,
      subject: subject.trim(),
      title: title.trim(),
      description: description.trim(),
      weekNumber: Number(weekNumber) || 1,
    });
    setBusy(false);
    if (res.success) {
      toast.success("Lesson plan created!");
      setTitle("");
      setDescription("");
      void refetch();
    } else {
      toast.error(res.message || "Failed to create lesson plan");
    }
  };

  if (loading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHeader title="Lesson Plans" subtitle="Plan your teaching week by week." />

      <Card className="space-y-4 p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet text-white shadow-md shadow-primary/25">
            <BookOpen className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold">Create a lesson plan</h2>
        </div>
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="field-label">Class *</label>
            <select
              className="field field-select"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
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
            <label className="field-label">Topic title *</label>
            <input
              className="field"
              placeholder="e.g. Introduction to Algebra"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label flex items-center gap-1.5">
              <CalendarRange className="size-4 text-primary" /> Week number *
            </label>
            <input
              type="number"
              min={1}
              className="field"
              value={weekNumber}
              onChange={(e) => setWeekNumber(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="field-label">Plan details / learning objectives *</label>
            <textarea
              className="field min-h-24 resize-y"
              placeholder="Describe the lesson plan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <button
              disabled={busy}
              type="submit"
              className="shine flex h-11 w-full items-center justify-center gap-2 rounded-xl gradient-brand text-sm font-semibold text-white shadow-lg shadow-primary/25 transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
            >
              <Save className="size-4" />
              {busy ? "Saving…" : "Save lesson plan"}
            </button>
          </div>
        </form>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-semibold">My saved plans</h2>
          <Badge variant="muted" className="ml-auto">
            {plans.length} plans
          </Badge>
        </div>
        {plans.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              title="No lesson plans yet"
              description="Plans you save will be listed here, ready to reference next time you teach."
              icon={<BookOpen className="size-6" />}
            />
          </Card>
        ) : (
          plans.map((p) => (
            <Card
              key={p.id || p._id}
              className="p-5 transition-all duration-200 hover:border-primary/25 hover:shadow-lift"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-lg font-semibold">
                  Week {p.weekNumber}: {p.title}
                </span>
                <Badge variant="teal">
                  {p.subject} · {p.classId?.name || "Class"}
                </Badge>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {p.description}
              </p>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
