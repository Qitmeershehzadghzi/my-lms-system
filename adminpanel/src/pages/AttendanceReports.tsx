/** AttendanceReports — filterable history with charts and CSV/print export. */
import { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { ComparisonBarChart, TrendLineChart } from "@/components/charts/Charts";
import { ReportFilters, type ReportFilterState } from "@/components/reports/ReportFilters";
import { Button } from "@/components/ui/button";
import { useFetch } from "@/hooks/useFetch";
import { attendanceApi, type AttendanceRow } from "@/services/attendanceApi";
import { classApi } from "@/services/classApi";
import { studentApi } from "@/services/studentApi";
import { teacherApi } from "@/services/teacherApi";
import { downloadCsv, formatDate, formatTime, toISODate } from "@/utils/formatters";

const defaultFilters = (): ReportFilterState => {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return {
    classId: "all",
    status: "all",
    personType: "all",
    personId: "all",
    from: toISODate(from),
    to: toISODate(to),
  };
};

export function AttendanceReports() {
  const [filters, setFilters] = useState<ReportFilterState>(defaultFilters);
  const patch = (p: Partial<ReportFilterState>) => setFilters((f) => ({ ...f, ...p }));

  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const { data: students } = useFetch(() => studentApi.getStudents(), []);
  const { data: teachers } = useFetch(() => teacherApi.getTeachers(), []);
  const { data: rows, loading } = useFetch(() => attendanceApi.getRecords(filters), [
    filters.classId,
    filters.status,
    filters.personType,
    filters.personId,
    filters.from,
    filters.to,
  ]);
  const { data: comparison } = useFetch(() => attendanceApi.getClassComparison(), []);
  const { data: trend } = useFetch(() => attendanceApi.getWeeklyTrend(14), []);

  const people = useMemo(() => {
    if (filters.personType === "teacher") return teachers ?? [];
    if (filters.personType === "student") return students ?? [];
    return [...(students ?? []), ...(teachers ?? [])];
  }, [filters.personType, students, teachers]);

  const records = rows ?? [];

  const columns: Column<AttendanceRow>[] = useMemo(
    () => [
      { key: "personName", header: "Name", sortable: true },
      {
        key: "personType",
        header: "Type",
        sortable: true,
        cell: (r) => <span className="capitalize">{r.personType}</span>,
      },
      { key: "className", header: "Class", sortable: true },
      { key: "date", header: "Date", sortable: true, cell: (r) => formatDate(r.date) },
      { key: "time", header: "Time", cell: (r) => formatTime(r.time) },
      { key: "status", header: "Status", sortable: true, cell: (r) => <StatusBadge status={r.status} /> },
    ],
    [],
  );

  return (
    <div>
      <PageHeader
        title="Attendance Reports"
        subtitle="Historical attendance across classes, people and date ranges."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadCsv(
                  "attendance-report.csv",
                  records.map((r) => ({
                    name: r.personName,
                    type: r.personType,
                    class: r.className,
                    date: r.date,
                    time: formatTime(r.time),
                    status: r.status,
                  })),
                );
                toast.success("Report exported as CSV");
              }}
              disabled={!records.length}
            >
              <Download className="size-4" /> Export CSV
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
          </>
        }
      />

      <ReportFilters
        value={filters}
        onChange={patch}
        onReset={() => setFilters(defaultFilters())}
        classes={classes ?? []}
        people={people}
      />

      <div className="mb-4 grid gap-4 xl:grid-cols-2">
        <section className="surface-card p-5">
          <h2 className="mb-3 font-display text-lg font-semibold">Attendance % by class</h2>
          <ComparisonBarChart data={comparison ?? []} height={260} />
        </section>
        <section className="surface-card p-5">
          <h2 className="mb-3 font-display text-lg font-semibold">Trend — last 14 days</h2>
          <TrendLineChart data={trend ?? []} height={260} />
        </section>
      </div>

      <DataTable
        columns={columns}
        rows={records}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={12}
        searchPlaceholder="Search by name or class…"
        emptyTitle="No attendance records"
        emptyDescription="Try widening the date range or clearing filters."
      />
    </div>
  );
}
