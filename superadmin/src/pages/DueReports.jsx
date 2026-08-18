import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { feeApi } from "@/services/feeApi";

export function DueReports() {
  const { data: reportsData, loading } = useFetch(() => feeApi.getDueReports(), []);
  const rows = Array.isArray(reportsData?.data)
    ? reportsData.data
    : Array.isArray(reportsData)
      ? reportsData
      : [];

  const columns = [
    {
      key: "student",
      header: "Student",
      cell: (r) => `${r.student?.name || "Student"} (${r.student?.grNumber || "N/A"})`,
    },
    { key: "class", header: "Class", cell: (r) => r.student?.class?.name || "N/A" },
    {
      key: "totalAssigned",
      header: "Total Fees",
      cell: (r) => <span className="font-mono">PKR {r.totalAssigned}</span>,
    },
    {
      key: "totalPaid",
      header: "Amount Paid",
      cell: (r) => <span className="font-mono text-success">PKR {r.totalPaid}</span>,
    },
    {
      key: "dueAmount",
      header: "Balance Due",
      cell: (r) => <span className="font-mono font-bold text-rose">PKR {r.dueAmount}</span>,
    },
    {
      key: "status",
      header: "Status",
      cell: (r) => {
        const v =
          r.status === "Paid" ? "default" : r.status === "Partial" ? "secondary" : "destructive";
        return <Badge variant={v}>{r.status}</Badge>;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Fee Due Reports"
        subtitle="Track outstanding balances and unpaid fee accounts by student and class."
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.student?.id || r.student?.name}
        searchPlaceholder="Filter due reports by student name..."
        emptyTitle="No due reports found"
        emptyDescription="All accounts are clear or no fee structures assigned."
      />
    </div>
  );
}
