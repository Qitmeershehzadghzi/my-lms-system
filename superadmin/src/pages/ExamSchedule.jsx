import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";

export function ExamSchedule() {
  const { data: examsData, loading, refetch } = useFetch(() => examApi.getExams(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [examType, setExamType] = useState("Midterm");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(examsData?.data)
    ? examsData.data
    : Array.isArray(examsData)
      ? examsData
      : [];

  const handleCreate = async () => {
    if (!title.trim() || !startDate || !endDate) {
      toast.error("Title, start date, and end date are required");
      return;
    }
    setBusy(true);
    const res = await examApi.createExam({
      title: title.trim(),
      examType,
      startDate,
      endDate,
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not create exam");
      return;
    }
    toast.success("Exam created successfully");
    setTitle("");
    setStartDate("");
    setEndDate("");
    setModalOpen(false);
    void refetch();
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure?")) return;
    const res = await examApi.deleteExam(id);
    if (res.success) {
      toast.success("Exam deleted");
      void refetch();
    } else {
      toast.error(res.message || "Could not delete exam");
    }
  };

  const columns = [
    {
      key: "title",
      header: "Exam Title",
      sortable: true,
      cell: (r) => <span className="font-semibold">{r.title}</span>,
    },
    { key: "examType", header: "Type", cell: (r) => <Badge variant="outline">{r.examType}</Badge> },
    {
      key: "startDate",
      header: "Start Date",
      cell: (r) => new Date(r.startDate).toLocaleDateString(),
    },
    { key: "endDate", header: "End Date", cell: (r) => new Date(r.endDate).toLocaleDateString() },
    { key: "status", header: "Status", cell: (r) => <Badge>{r.status?.toUpperCase()}</Badge> },
    {
      key: "actions",
      header: "Actions",
      cell: (r) => (
        <Button variant="ghost" size="icon" onClick={() => void handleDelete(r.id)}>
          <Trash2 className="size-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Exam Schedules"
        subtitle="Manage term exams, monthly tests, and date sheets."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Create Exam
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search exams..."
        emptyTitle="No exams scheduled"
        emptyDescription="Create your first exam term."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Create Exam Term"
        description="Set up a new examination period."
        footer={
          <Button
            disabled={!title.trim() || !startDate || !endDate || busy}
            onClick={() => void handleCreate()}
          >
            {busy ? "Creating..." : "Create Exam"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Exam Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Midterm Exams 2026"
            />
          </div>
          <div className="space-y-2">
            <Label>Exam Type</Label>
            <select
              className="field field-select h-10"
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
            >
              {["Midterm", "Final", "Monthly Test", "Quiz", "Terminal"].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Date *</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>End Date *</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
