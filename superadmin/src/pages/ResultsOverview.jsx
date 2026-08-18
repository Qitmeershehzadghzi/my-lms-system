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
      cell: (r) => `${r.studentId?.name || "Student"} (${r.studentId?.grNumber || "N/A"})`,
    },
    { key: "exam", header: "Exam", cell: (r) => r.examId?.title || "N/A" },
    { key: "class", header: "Class", cell: (r) => r.classId?.name || "N/A" },
    { key: "subject", header: "Subject", cell: (r) => r.subject },
    { key: "marks", header: "Marks Obtained", cell: (r) => `${r.marksObtained} / ${r.maxMarks}` },
    { key: "grade", header: "Grade", cell: (r) => <Badge variant="outline">{r.grade}</Badge> },
  ];

  return (
    <div>
      <PageHeader
        title="Results Overview"
        subtitle="View all recorded examination results across classes and subjects."
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search results by student, subject, or exam..."
        emptyTitle="No exam results found"
        emptyDescription="Teachers can enter marks to populate this list."
      />
    </div>
  );
}
