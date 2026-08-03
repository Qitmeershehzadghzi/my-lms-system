/** ResultsOverview — view/edit marks entered by teachers with a publish toggle. */
import { useMemo, useState } from "react";
import { Pencil, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { examApi } from "@/services/examApi";
import { gradeForPercentage } from "@/utils/constants";
export function ResultsOverview() {
  const { data: exams } = useFetch(() => examApi.getExams(), []);
  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const [examId, setExamId] = useState("e2");
  const [classId, setClassId] = useState("all");
  const {
    data: results,
    loading,
    refetch,
  } = useFetch(() => examApi.getResults(examId, classId), [examId, classId]);
  const [drafts, setDrafts] = useState({});
  const [editingId, setEditingId] = useState(null);
  const rows = results ?? [];
  const exam = exams?.find((e) => e.id === examId);
  const startEdit = (row) => {
    setEditingId(row.id);
    setDrafts((d) => ({ ...d, [row.id]: String(row.marks) }));
  };
  const saveMarks = async (row) => {
    const marks = Number(drafts[row.id]);
    if (Number.isNaN(marks) || marks < 0 || marks > row.maxMarks) {
      toast.error("Enter a valid mark within the maximum.");
      return;
    }
    const res = await examApi.updateResult(row.id, marks);
    toast.success(res.message);
    setEditingId(null);
    void refetch();
  };
  const columns = useMemo(
    () => [
      {
        key: "studentName",
        header: "Student",
        sortable: true,
        cell: (row) => (
          <div>
            <p className="font-medium">{row.studentName}</p>
            <p className="text-xs text-muted-foreground">{row.rollNo}</p>
          </div>
        ),
      },
      { key: "className", header: "Class", sortable: true },
      { key: "subject", header: "Subject", sortable: true },
      {
        key: "marks",
        header: "Marks",
        sortable: true,
        value: (row) => row.marks,
        cell: (row) =>
          editingId === row.id ? (
            <div className="flex items-center gap-2">
              <Input
                type="number"
                className="w-20"
                defaultValue={drafts[row.id]}
                onChange={(e) => setDrafts((d) => ({ ...d, [row.id]: e.target.value }))}
                autoFocus
              />
              <Button size="sm" onClick={() => saveMarks(row)}>
                <Save className="size-3" /> Save
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span>
                {row.marks}/{row.maxMarks}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Edit marks"
                onClick={() => startEdit(row)}
              >
                <Pencil className="size-3.5" />
              </Button>
            </div>
          ),
      },
      {
        key: "pct",
        header: "%",
        sortable: true,
        cell: (row) => `${row.pct}%`,
      },
      {
        key: "grade",
        header: "Grade",
        sortable: true,
        value: (row) => row.grade,
        cell: (row) => <StatusBadge status={gradeForPercentage(row.pct)} />,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editingId, drafts, rows],
  );
  return (
    <div>
      <PageHeader
        title="Results Overview"
        subtitle="Review marks entered by teachers, edit outliers and publish results."
        actions={
          <div className="flex gap-2">
            <Select value={examId} onValueChange={setExamId}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(exams ?? []).map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {(classes ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={exam?.published ? "outline" : "default"}
              onClick={async () => {
                if (!exam) return;
                const res = await examApi.setPublished(exam.id, !exam.published);
                toast.success(res.message);
                void refetch();
              }}
            >
              {exam?.published ? "Unpublish" : "Publish results"}
            </Button>
          </div>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={12}
        searchPlaceholder="Search by student or subject…"
        emptyTitle="No results for this selection"
        emptyDescription="Pick a different exam or class."
      />
    </div>
  );
}
