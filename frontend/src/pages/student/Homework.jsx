import { useState } from "react";
import { ClipboardList, Send } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { homeworkApi } from "@/services/homeworkApi";

export default function StudentHomework() {
  const { data, loading, refetch } = useFetch(() => homeworkApi.getHomework(), []);
  const [submittingId, setSubmittingId] = useState(null);
  const [submissionText, setSubmissionText] = useState("");
  const [busy, setBusy] = useState(false);

  if (loading) return <Loader />;

  const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  const handleSubmit = async (id) => {
    if (!submissionText.trim()) return;
    setBusy(true);
    const res = await homeworkApi.submitHomework(id, { submissionText });
    setBusy(false);
    if (res.success) {
      alert("Homework submitted successfully!");
      setSubmittingId(null);
      setSubmissionText("");
      void refetch();
    } else {
      alert(res.message || "Could not submit homework");
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">My Homework Assignments</h1>
        </div>
      </Card>

      {items.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No pending homework assignments.</Card>
      ) : (
        <div className="space-y-4">
          {items.map((hw) => (
            <Card key={hw.id || hw._id} className="p-4 space-y-3">
              <div className="flex justify-between items-center">
                <Badge variant="primary">{hw.subject}</Badge>
                <span className="text-xs text-muted-foreground">Due: {new Date(hw.dueDate).toLocaleDateString()}</span>
              </div>
              <p className="font-semibold text-lg">{hw.title}</p>
              <p className="text-sm text-muted-foreground">{hw.description}</p>
              
              {submittingId === (hw.id || hw._id) ? (
                <div className="space-y-2 pt-2 border-t">
                  <textarea
                    className="w-full p-2 border rounded-md text-sm"
                    placeholder="Type your submission answers..."
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <button
                      disabled={busy}
                      onClick={() => void handleSubmit(hw.id || hw._id)}
                      className="px-3 py-1 bg-primary text-white rounded text-sm flex items-center gap-1"
                    >
                      <Send className="h-3 w-3" /> {busy ? "Submitting..." : "Submit Answer"}
                    </button>
                    <button
                      onClick={() => setSubmittingId(null)}
                      className="px-3 py-1 bg-gray-200 text-gray-800 rounded text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setSubmittingId(hw.id || hw._id)}
                  className="px-3 py-1 bg-primary/10 text-primary hover:bg-primary/20 rounded text-xs font-semibold"
                >
                  Submit Homework
                </button>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
