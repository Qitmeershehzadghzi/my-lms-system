import { useMemo, useState } from "react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { ChildSwitcher } from "@/components/parent/ChildSwitcher";
import { useParentChild } from "@/hooks/useParentChild";
import { useFetch } from "@/hooks/useFetch";
import { forUser, summarize } from "@/services/attendanceApi";
import { formatDate } from "@/utils/formatters";

/** Parent — child's attendance history with calendar and records. */
export default function ChildAttendance() {
  const { children, child, setChildId, loading: childrenLoading } = useParentChild();
  const { data, loading } = useFetch(
    () => (child ? forUser(child.id) : Promise.resolve({ success: true, data: [], message: "" })),
    [child?.id],
  );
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

  if (childrenLoading || loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Child Attendance"
        subtitle={child ? `${child.name}'s attendance history` : "Select a child"}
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

      <ChildSwitcher children={children} childId={child?.id} setChildId={setChildId} />

      {child && (
        <>
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-display text-xl font-semibold">{child.name}</div>
              <div className="text-xs text-muted-foreground">Roll No. {child.rollNo}</div>
            </div>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1 text-success">
                <span className="h-3 w-3 rounded bg-success/40" /> {summary.present} present
              </span>
              <span className="flex items-center gap-1 text-[color:var(--warning)]">
                <span className="h-3 w-3 rounded bg-warning/50" /> {summary.late} late
              </span>
              <span className="flex items-center gap-1 text-destructive">
                <span className="h-3 w-3 rounded bg-destructive/40" /> {summary.absent} absent
              </span>
            </div>
          </Card>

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
                        <td>
                          {new Date(r.date).toLocaleDateString("en-GB", { weekday: "short" })}
                        </td>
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
        </>
      )}
    </div>
  );
}
