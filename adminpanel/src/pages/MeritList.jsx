/** MeritList — auto-ranked student leaderboard per class and exam. */
import { useState } from "react";
import { Trophy } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { examApi } from "@/services/examApi";
const MEDALS = ["🥇", "🥈", "🥉"];
export function MeritList() {
  const { data: exams } = useFetch(() => examApi.getExams(), []);
  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const [examId, setExamId] = useState("e2");
  const [classId, setClassId] = useState("all");
  const { data: merit, loading } = useFetch(
    () => examApi.getMeritList(examId, classId),
    [examId, classId],
  );
  const rows = merit ?? [];
  const columns = [
    {
      key: "rank",
      header: "Rank",
      sortable: true,
      cell: (row) => (
        <span className="font-display text-lg font-bold text-primary">
          {MEDALS[row.rank - 1] ?? `#${row.rank}`}
        </span>
      ),
    },
    {
      key: "name",
      header: "Student",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.rollNo}</p>
        </div>
      ),
    },
    { key: "className", header: "Class", sortable: true },
    { key: "avgPct", header: "Average %", sortable: true, cell: (row) => `${row.avgPct}%` },
    { key: "gpa", header: "GPA", sortable: true, cell: (row) => row.gpa.toFixed(2) },
    {
      key: "grade",
      header: "Grade",
      sortable: true,
      cell: (row) => (
        <Badge variant="secondary" className="font-semibold">
          {row.grade}
        </Badge>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="Merit List"
        subtitle="Auto-ranked students by average marks for the selected exam and class."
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
          </div>
        }
      />

      <div className="surface-card mb-4 flex items-center gap-3 p-4">
        <Trophy className="size-6 text-primary" />
        <div>
          <p className="text-sm font-medium">
            {rows[0] ? `${rows[0].name} leads with ${rows[0].avgPct}%` : "No rankings yet"}
          </p>
          <p className="text-xs text-muted-foreground">
            {rows.length} students ranked for this exam.
          </p>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.studentId}
        pageSize={15}
        searchable={false}
        emptyTitle="No merit list available"
        emptyDescription="Pick a different exam or class with recorded results."
      />
    </div>
  );
}
