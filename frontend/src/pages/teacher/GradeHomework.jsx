import { useState } from "react";
import { ClipboardList, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { homeworkApi } from "@/services/homeworkApi";
import { cn } from "@/lib/utils";

const GRADES = ["A+", "A", "B", "C", "F"];

export default function TeacherGradeHomework() {
  const { data, loading } = useFetch(() => homeworkApi.getHomework(), []);
  const [selectedHwId, setSelectedHwId] = useState("");
  const [submissions, setSubmissions] = useState([]);
  const [loadingSub, setLoadingSub] = useState(false);

  const homeworkList = Array.isArray(data)
    ? data
    : Array.isArray(data?.data)
      ? data.data
      : [];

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
      toast.success(`Submission graded: ${grade}`);
      void handleSelectHw(selectedHwId);
    } else {
      toast.error(res.message || "Failed to grade submission");
    }
  };

  if (loading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    );

  return (
    <div className="space-y-6">
      <PageHeader title="Grade Homework" subtitle="Review and grade student submissions." />

      <Card className="space-y-4 p-5">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet text-white shadow-md shadow-primary/25">
            <ClipboardList className="size-4" />
          </span>
          <h2 className="font-display text-lg font-semibold">Select assignment</h2>
        </div>
        <select
          className="field field-select"
          value={selectedHwId}
          onChange={(e) => void handleSelectHw(e.target.value)}
        >
          <option value="">Select homework</option>
          {homeworkList.map((hw) => (
            <option key={hw.id || hw._id} value={hw.id || hw._id}>
              {hw.title} ({hw.subject})
            </option>
          ))}
        </select>
      </Card>

      {loadingSub && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {!loadingSub && selectedHwId && submissions.length === 0 && (
        <Card className="p-0">
          <EmptyState
            title="No submissions yet"
            description="When students submit this assignment, their answers will appear here for grading."
            icon={<ClipboardList className="size-6" />}
          />
        </Card>
      )}

      {submissions.length > 0 && !loadingSub && (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <Card
              key={sub.id || sub._id}
              className="p-5 transition-all duration-200 hover:border-primary/25 hover:shadow-lift"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{sub.studentId?.name || "Student"}</span>
                {sub.studentId?.grNumber && (
                  <span className="text-xs text-muted-foreground">({sub.studentId.grNumber})</span>
                )}
                <Badge
                  variant={sub.status === "graded" ? "success" : "warning"}
                  dot
                  className="ml-auto"
                >
                  {sub.status?.toUpperCase()}
                </Badge>
              </div>
              <p className="mt-3 whitespace-pre-wrap rounded-xl border border-border bg-muted/30 p-3 text-sm text-foreground">
                {sub.submissionText || "No text provided"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Assign grade:</span>
                {GRADES.map((g) => (
                  <button
                    key={g}
                    onClick={() => void handleGrade(sub.id || sub._id, g)}
                    className={cn(
                      "h-9 min-w-9 rounded-lg border px-2.5 text-xs font-bold transition-all duration-150 active:scale-[0.95]",
                      sub.grade === g
                        ? "border-primary bg-primary text-white shadow-sm"
                        : "border-border bg-card text-primary hover:bg-primary-soft",
                    )}
                  >
                    {g}
                  </button>
                ))}
                {sub.grade && (
                  <span className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-success">
                    <CheckCircle className="size-4" /> Current: {sub.grade}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
