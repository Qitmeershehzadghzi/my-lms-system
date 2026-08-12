import { useState } from "react";
import { BookOpen } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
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

  const plans = Array.isArray(plansData?.data) ? plansData.data : [];
  const classes = Array.isArray(classesData?.data) ? classesData.data : [];

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!classId || !subject.trim() || !title.trim() || !description.trim()) {
      alert("Please fill all required fields");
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
      alert("Lesson plan created!");
      setTitle("");
      setDescription("");
      void refetch();
    } else {
      alert(res.message || "Failed to create lesson plan");
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <h1 className="font-display text-xl font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" /> Teacher Lesson Plans
        </h1>
        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold">Class *</label>
            <select className="w-full mt-1 p-2 border rounded" value={classId} onChange={(e) => setClassId(e.target.value)}>
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Subject *</label>
            <input className="w-full mt-1 p-2 border rounded" placeholder="e.g. Mathematics" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold">Topic Title *</label>
            <input className="w-full mt-1 p-2 border rounded" placeholder="e.g. Introduction to Algebra" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold">Week Number *</label>
            <input type="number" className="w-full mt-1 p-2 border rounded" value={weekNumber} onChange={(e) => setWeekNumber(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs font-semibold">Plan Details / Learning Objectives *</label>
            <textarea className="w-full mt-1 p-2 border rounded h-20" placeholder="Describe the lesson plan..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="md:col-span-2">
            <button disabled={busy} type="submit" className="w-full py-2 bg-primary text-white font-medium rounded">
              {busy ? "Saving..." : "Save Lesson Plan"}
            </button>
          </div>
        </form>
      </Card>

      <div className="space-y-4">
        <h2 className="font-semibold text-lg">My Saved Lesson Plans</h2>
        {plans.length === 0 ? (
          <Card className="text-center py-6 text-muted-foreground">No lesson plans created yet.</Card>
        ) : (
          plans.map((p) => (
            <Card key={p.id || p._id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-lg">Week {p.weekNumber}: {p.title}</span>
                <span className="text-xs text-primary font-medium">{p.subject} ({p.classId?.name || "Class"})</span>
              </div>
              <p className="text-sm text-muted-foreground">{p.description}</p>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
