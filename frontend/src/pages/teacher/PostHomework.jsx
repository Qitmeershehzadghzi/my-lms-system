import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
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

  const classes = Array.isArray(classesData?.data) ? classesData.data : [];

  const handlePost = async (e) => {
    e.preventDefault();
    if (!classId || !subject.trim() || !title.trim() || !dueDate) {
      alert("Please fill all required fields");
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
      alert("Homework posted successfully!");
      setTitle("");
      setDescription("");
      setDueDate("");
    } else {
      alert(res.message || "Failed to post homework");
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <Card className="max-w-xl mx-auto space-y-4">
        <h1 className="font-display text-xl font-semibold flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-primary" /> Post New Homework Assignment
        </h1>
        <form onSubmit={handlePost} className="space-y-4">
          <div>
            <label className="text-xs font-semibold">Select Class *</label>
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
            <label className="text-xs font-semibold">Assignment Title *</label>
            <input className="w-full mt-1 p-2 border rounded" placeholder="e.g. Exercise 4.2 Questions 1-5" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold">Due Date *</label>
            <input type="date" className="w-full mt-1 p-2 border rounded" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-semibold">Instructions / Description</label>
            <textarea className="w-full mt-1 p-2 border rounded h-24" placeholder="Detail the assignment instructions..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <button disabled={busy} type="submit" className="w-full py-2 bg-primary text-white font-medium rounded">
            {busy ? "Posting..." : "Post Homework"}
          </button>
        </form>
      </Card>
    </div>
  );
}
