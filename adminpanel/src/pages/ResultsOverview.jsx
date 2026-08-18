import { FileDown } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";

export function ResultsOverview() {
  const { data: resultsData, loading } = useFetch(() => examApi.getResults(), []);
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
      cell: (r) => <span className="font-medium text-xs">{r.subject}</span>,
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
