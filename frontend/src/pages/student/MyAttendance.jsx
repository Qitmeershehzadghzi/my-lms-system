import { useMemo, useState } from "react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forUser, summarize } from "@/services/attendanceApi";
import { formatDate } from "@/utils/formatters";

/** Student attendance history — month filter, calendar grid and records table. */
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
  const map = new Map(records.map((r) => [r.date, r.status]));

  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const firstDay = new Date(y, m - 1, 1).getDay();

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        subtitle={`${summary.present} present · ${summary.late} late · ${summary.absent} absent this month`}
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-display text-lg font-semibold">Calendar</h2>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <div key={i} className="py-1 font-semibold">
                {d}
              </div>
            ))}
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`e${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dateStr = `${month}-${String(i + 1).padStart(2, "0")}`;
              const s = map.get(dateStr);
              const bg =
                s === "present"
                  ? "bg-success/20 text-success"
                  : s === "late"
                    ? "bg-warning/25 text-[color:var(--warning)]"
                    : s === "absent"
                      ? "bg-destructive/15 text-destructive"
                      : "bg-muted text-muted-foreground";
              return (
                <div
                  key={dateStr}
                  className={`flex aspect-square items-center justify-center rounded-md text-xs font-medium ${bg}`}
                >
                  {i + 1}
                </div>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-xs">
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-success/40" /> Present
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-warning/50" /> Late
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-destructive/40" /> Absent
            </span>
          </div>
        </Card>

        <Card>
          <h2 className="mb-4 font-display text-lg font-semibold">Records</h2>
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card text-left text-xs uppercase text-muted-foreground">
                <tr>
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
    </div>
  );
}
