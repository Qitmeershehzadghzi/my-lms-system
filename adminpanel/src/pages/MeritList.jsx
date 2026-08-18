import { useState } from "react";
import { Trophy, Medal, Award } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";
import { classApi } from "@/services/classApi";

export function MeritList() {
  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");

  const { data: examsData } = useFetch(() => examApi.getExams(), []);
  const { data: classesData } = useFetch(() => classApi.getClasses(), []);
  const { data: meritData, loading } = useFetch(
    () => examApi.getMeritList(selectedExam || undefined, selectedClass !== "all" ? selectedClass : undefined),
    [selectedExam, selectedClass],
  );

  const exams = Array.isArray(examsData?.data) ? examsData.data : Array.isArray(examsData) ? examsData : [];
  const classes = Array.isArray(classesData?.data) ? classesData.data : Array.isArray(classesData) ? classesData : [];
  const rows = Array.isArray(meritData?.data)
    ? meritData.data
    : Array.isArray(meritData)
      ? meritData
      : [];

  const columns = [
    {
      key: "rank",
      header: "Position / Rank",
      cell: (r) => (
        <div className="flex items-center gap-2">
          {r.rank === 1 ? (
            <span className="flex size-7 items-center justify-center rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">
              <Trophy className="size-4" />
            </span>
          ) : r.rank === 2 ? (
            <span className="flex size-7 items-center justify-center rounded-full bg-slate-300/15 text-slate-300 border border-slate-300/30">
              <Medal className="size-4" />
            </span>
          ) : r.rank === 3 ? (
            <span className="flex size-7 items-center justify-center rounded-full bg-amber-700/15 text-amber-700 border border-amber-700/30">
              <Award className="size-4" />
            </span>
          ) : (
            <Badge variant="outline">#{r.rank}</Badge>
          )}
          <span className="font-bold text-sm">Position #{r.rank}</span>
        </div>
      ),
    },
    {
      key: "student",
      header: "Student Name",
      cell: (r) => (
        <div>
          <p className="font-semibold text-foreground text-sm">{r.student?.name || "Student"}</p>
          <span className="font-mono text-xs text-muted-foreground">GR: {r.student?.grNumber || "N/A"}</span>
        </div>
      ),
    },
    { key: "class", header: "Class", cell: (r) => r.class?.name || "N/A" },
    {
      key: "total",
      header: "Total Marks",
      cell: (r) => (
        <span className="font-mono text-xs font-semibold">
          {r.totalObtained} / {r.totalMax}
        </span>
      ),
    },
    {
      key: "percentage",
      header: "Percentage",
      cell: (r) => (
        <span className="font-mono font-bold text-sm text-primary">
          {r.percentage}%
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Merit List & Rankings"
        subtitle="Automated class rankings calculated from recorded exam results."
      />

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-muted/20 p-4 rounded-xl border border-border">
        <div>
          <Label className="text-xs font-medium text-muted-foreground mb-1 block">Filter by Exam</Label>
          <select
            className="field field-select h-9 text-xs"
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
          >
            <option value="">All Exams</option>
            {exams.map((ex) => (
              <option key={ex.id || ex._id} value={ex.id || ex._id}>
                {ex.title} ({ex.examType || "Term"})
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label className="text-xs font-medium text-muted-foreground mb-1 block">Filter by Class</Label>
          <select
            className="field field-select h-9 text-xs"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
          >
            <option value="all">All Classes</option>
            {classes.map((c) => (
              <option key={c.id || c._id} value={c.id || c._id}>
                {c.name} (Grade {c.grade}-{c.section})
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.rank || r.student?._id || r.student?.id}
        searchPlaceholder="Filter merit list by student name or class..."
        emptyTitle="No merit rankings available"
        emptyDescription="Select an exam with recorded marks to generate position rankings."
      />
    </div>
  );
}
