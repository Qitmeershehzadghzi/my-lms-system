import { useState } from "react";
import { ClipboardList, CheckCircle } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { homeworkApi } from "@/services/homeworkApi";

export default function TeacherGradeHomework() {
  const { data, loading } = useFetch(() => homeworkApi.getHomework(), []);
  const [selectedHwId, setSelectedHwId] = useState("");
  const [submissions, setSubmissions] = useState([]);
  const [loadingSub, setLoadingSub] = useState(false);

  const homeworkList = Array.isArray(data?.data) ? data.data : [];

  const handleSelectHw = async (id) => {
    setSelectedHwId(id);
    if (!id) {
      setSubmissions([]);
      return;
    }
    setLoadingSub(true);
    const res = await homeworkApi.getSubmissions(id);
    setLoadingSub(false);
    if (res.success) {
      setSubmissions(Array.isArray(res.data) ? res.data : []);
    }
  };

  const handleGrade = async (subId, grade) => {
    const res = await homeworkApi.gradeSubmission(subId, { grade, feedback: "Good effort" });
    if (res.success) {
      alert("Submission graded");
      void handleSelectHw(selectedHwId);
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <h1 className="font-display text-xl font-semibold flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-primary" /> Grade Homework Submissions
        </h1>
        <div>
          <label className="text-xs font-semibold">Select Assignment</label>
          <select className="w-full mt-1 p-2 border rounded" value={selectedHwId} onChange={(e) => void handleSelectHw(e.target.value)}>
            <option value="">Select Homework</option>
            {homeworkList.map((hw) => (
              <option key={hw.id || hw._id} value={hw.id || hw._id}>{hw.title} ({hw.subject})</option>
            ))}
          </select>
        </div>
      </Card>

      {loadingSub && <Loader />}

      {submissions.length > 0 && (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <Card key={sub.id || sub._id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-semibold">{sub.studentId?.name || "Student"} ({sub.studentId?.grNumber})</span>
                <Badge variant={sub.status === "graded" ? "success" : "warning"}>{sub.status?.toUpperCase()}</Badge>
              </div>
              <p className="text-sm bg-gray-50 p-2 rounded border">{sub.submissionText || "No text provided"}</p>
              <div className="flex items-center gap-2 pt-2">
                <span className="text-xs font-semibold">Assign Grade:</span>
                {["A+", "A", "B", "C", "F"].map((g) => (
                  <button
                    key={g}
                    onClick={() => void handleGrade(sub.id || sub._id, g)}
                    className="px-2 py-1 bg-primary/10 hover:bg-primary text-primary hover:text-white text-xs font-bold rounded"
                  >
                    {g}
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
