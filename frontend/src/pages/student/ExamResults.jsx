import { Award } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";

export default function StudentExamResults() {
  const { data, loading } = useFetch(() => examApi.getMyResults(), []);

  if (loading) return <Loader />;

  const results = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">My Exam Results</h1>
        </div>
      </Card>

      {results.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No exam results published yet.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((res) => (
            <Card key={res.id || res._id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-muted-foreground">{res.examId?.title || "Exam"}</span>
                <Badge variant="primary">Grade {res.grade}</Badge>
              </div>
              <p className="font-semibold text-lg">{res.subject}</p>
              <p className="text-sm font-mono text-primary">Score: {res.marksObtained} / {res.maxMarks}</p>
              {res.remarks && <p className="text-xs text-muted-foreground">Remarks: {res.remarks}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
