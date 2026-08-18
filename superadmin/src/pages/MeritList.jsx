import { Trophy } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";

export function MeritList() {
  const { data: meritData, loading } = useFetch(() => examApi.getMeritList(), []);
  const rows = Array.isArray(meritData?.data)
    ? meritData.data
    : Array.isArray(meritData)
      ? meritData
      : [];

  const columns = [
    {
      key: "rank",
      header: "Rank",
      cell: (r) => (
        <div className="flex items-center gap-2">
          {r.rank === 1 ? (
            <Trophy className="size-5 text-amber-500 font-bold" />
          ) : (
            <Badge variant="secondary">#{r.rank}</Badge>
          )}
          <span className="font-bold">Position #{r.rank}</span>
        </div>
      ),
    },
    {
      key: "student",
      header: "Student Name",
      cell: (r) => `${r.student?.name || "Student"} (${r.student?.grNumber || "N/A"})`,
    },
    { key: "class", header: "Class", cell: (r) => r.class?.name || "N/A" },
    { key: "total", header: "Total Score", cell: (r) => `${r.totalObtained} / ${r.totalMax}` },
    {
      key: "percentage",
      header: "Percentage",
      cell: (r) => <span className="font-semibold text-primary">{r.percentage}%</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Merit List & Rankings"
        subtitle="Automated class rankings calculated from recorded exam results."
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.rank || r.student?._id}
        searchPlaceholder="Filter merit list..."
        emptyTitle="No merit rankings yet"
        emptyDescription="Enter student exam results to generate rankings."
      />
    </div>
  );
}
