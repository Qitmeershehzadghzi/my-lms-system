import { useMemo, useState } from "react";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { CalendarCheck, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forUser, summarize } from "@/services/attendanceApi";
import { formatDate } from "@/utils/formatters";

/** Teacher's own attendance history with monthly summary. */
export default function MyAttendance() {
  const { user } = useAuth();
  const { data, loading } = useFetch(() => forUser(user.id), [user?.id]);
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const records = useMemo(
    () =>
      (data ?? [])
        .filter((r) => r.date.startsWith(month))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data, month],
  );
  const months = useMemo(
    () =>
      Array.from(new Set((data ?? []).map((r) => r.date.slice(0, 7))))
        .sort()
        .reverse(),
    [data],
  );
  const summary = useMemo(() => summarize(records), [records]);

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        subtitle="Your presence history for this term."
        actions={
          <select
            className="rounded-lg border border-input bg-card px-3 py-2 text-sm"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            {months.map((mo) => (
              <option key={mo} value={mo}>
                {new Date(mo + "-01").toLocaleDateString("en-GB", {
                  month: "long",
                  year: "numeric",
                })}
              </option>
            ))}
          </select>
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Attendance"
          value={`${summary.percentage}%`}
          hint="This month"
          accent="primary"
          icon={<CalendarCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Present"
          value={summary.present}
          accent="success"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="Late"
          value={summary.late}
          accent="warning"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Absent"
          value={summary.absent}
          accent="danger"
          icon={<XCircle className="h-5 w-5" />}
        />
      </div>

      <Card>
        <h2 className="mb-4 font-display text-lg font-semibold">Records</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                <th className="py-2">Date</th>
                <th>Day</th>
                <th className="text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="py-2">{formatDate(r.date)}</td>
                  <td>{new Date(r.date).toLocaleDateString("en-GB", { weekday: "short" })}</td>
                  <td className="text-right">
                    <Badge
                      variant={
                        r.status === "present"
                          ? "success"
                          : r.status === "late"
                            ? "warning"
                            : "danger"
                      }
                    >
                      {r.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
