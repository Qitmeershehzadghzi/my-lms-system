/** DueReports — defaulter list by class/term with export. */
import { useState } from "react";
import { Download, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { feeApi } from "@/services/feeApi";
import { downloadCsv, formatDate, formatMoney } from "@/utils/formatters";
export function DueReports() {
  const [classId, setClassId] = useState("all");
  const [term, setTerm] = useState("all");
  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const { data: rows, loading } = useFetch(
    () => feeApi.getDueList({ classId, term }),
    [classId, term],
  );
  const due = rows ?? [];
  const totalDue = due.reduce((sum, r) => sum + r.balance, 0);
  const exportList = () => {
    downloadCsv(
      "due-report.csv",
      due.map((r) => ({
        name: r.studentName,
        rollNo: r.rollNo,
        class: r.className,
        term: r.term,
        total: r.total,
        paid: r.paid,
        balance: r.balance,
        dueDate: r.dueDate,
      })),
    );
    toast.success("Due report exported");
  };
  const columns = [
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
    { key: "term", header: "Term", sortable: true },
    {
      key: "paid",
      header: "Paid",
      sortable: true,
      value: (row) => row.paid,
      cell: (row) => formatMoney(row.paid),
    },
    {
      key: "balance",
      header: "Balance",
      sortable: true,
      value: (row) => row.balance,
      cell: (row) => (
        <span className="font-semibold text-destructive">{formatMoney(row.balance)}</span>
      ),
    },
    { key: "dueDate", header: "Due date", sortable: true, cell: (row) => formatDate(row.dueDate) },
    {
      key: "status",
      header: "Status",
      sortable: true,
      cell: (row) => <StatusBadge status={row.status} />,
    },
  ];
  return (
    <div>
      <PageHeader
        title="Due Reports"
        subtitle="Students with outstanding balances, grouped by class and term."
        actions={
          <>
            <div className="flex gap-2">
              <Select value={classId} onValueChange={setClassId}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="Class" />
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
              <Select value={term} onValueChange={setTerm}>
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Term" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All terms</SelectItem>
                  <SelectItem value="Term 1">Term 1</SelectItem>
                  <SelectItem value="Term 2">Term 2</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={exportList} disabled={!due.length}>
              <Download className="size-4" /> Export CSV
            </Button>
          </>
        }
      />

      <div className="surface-card mb-4 flex items-center gap-3 p-4">
        <AlertTriangle className="size-6 text-warning" />
        <div>
          <p className="text-sm font-medium">{due.length} students have outstanding balances</p>
          <p className="text-xs text-muted-foreground">
            Total outstanding: {formatMoney(totalDue)}
          </p>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={due}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={15}
        searchPlaceholder="Search by student or roll number…"
        emptyTitle="No defaulters 🎉"
        emptyDescription="Everyone is up to date for this selection."
      />
    </div>
  );
}
