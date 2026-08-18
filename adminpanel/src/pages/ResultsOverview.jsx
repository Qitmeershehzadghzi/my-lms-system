import { useState } from "react";
import { FileDown, Award, CheckCircle2, Filter } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";
import { classApi } from "@/services/classApi";

export function ResultsOverview() {
  const [selectedExam, setSelectedExam] = useState("");
  const [selectedClass, setSelectedClass] = useState("all");

  const { data: examsData } = useFetch(() => examApi.getExams(), []);
  const { data: classesData } = useFetch(() => classApi.getClasses(), []);
  const { data: resultsData, loading } = useFetch(
    () => examApi.getResults(selectedExam || undefined, selectedClass !== "all" ? selectedClass : undefined),
    [selectedExam, selectedClass],
  );

  const exams = Array.isArray(examsData?.data) ? examsData.data : Array.isArray(examsData) ? examsData : [];
  const classes = Array.isArray(classesData?.data) ? classesData.data : Array.isArray(classesData) ? classesData : [];
  const rows = Array.isArray(resultsData?.data)
    ? resultsData.data
    : Array.isArray(resultsData)
      ? resultsData
      : [];

  const columns = [
    {
      key: "student",
      header: "Student",
      cell: (r) => (
        <div>
          <p className="font-semibold text-sm text-foreground">{r.studentId?.name || "Student"}</p>
          <span className="font-mono text-xs text-muted-foreground">
            GR: {r.studentId?.grNumber || "N/A"}
          </span>
        </div>
      ),
    },
    { key: "exam", header: "Exam", cell: (r) => r.examId?.title || "N/A" },
    { key: "class", header: "Class", cell: (r) => r.classId?.name || "N/A" },
    {
      key: "subject",
      header: "Subject",
      cell: (r) => <span className="font-semibold text-xs text-foreground">{r.subject}</span>,
    },
    {
      key: "marks",
      header: "Marks Obtained",
      cell: (r) => (
        <span className="font-mono text-xs font-bold">
          {r.marksObtained} / {r.maxMarks}
        </span>
      ),
    },
    {
      key: "grade",
      header: "Grade",
      cell: (r) => {
        const isHigh = r.grade === "A+" || r.grade === "A";
        const isFail = r.grade === "F";
        return (
          <Badge variant={isHigh ? "default" : isFail ? "destructive" : "secondary"}>
            {r.grade}
          </Badge>
        );
      },
    },
    {
      key: "remarks",
      header: "Teacher Remarks",
      cell: (r) => <span className="text-xs text-muted-foreground italic">{r.remarks || "—"}</span>,
    },
    {
      key: "actions",
      header: "Report Card",
      cell: (r) => {
        const sId = r.studentId?._id || r.studentId?.id || r.studentId;
        const eId = r.examId?._id || r.examId?.id || r.examId;
        const pdfUrl = examApi.getReportCardPdfUrl(sId, eId);
        return (
          <a
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 transition"
            title="Download Urdu-Ready Result Card (PDF)"
          >
            <FileDown className="size-3.5" /> Result Card (PDF)
          </a>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results Overview & Report Cards"
        subtitle="View exam marks and generate official Pakistani Urdu-ready report cards."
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
        rowKey={(r) => r.id || r._id}
        searchPlaceholder="Search results by student, subject, or exam..."
        emptyTitle="No exam results found"
        emptyDescription="Teachers can enter marks to populate this list."
      />
    </div>
  );
}
