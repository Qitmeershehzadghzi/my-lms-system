import { CalendarCheck, CheckCircle2, XCircle, Clock3, UserX } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { attendanceApi } from "@/services/attendanceApi";
import { cn } from "@/lib/utils";

const STATUS_META = {
  present: { label: "Present", icon: CheckCircle2, variant: "success", dot: "bg-success" },
  late: { label: "Late", icon: Clock3, variant: "warning", dot: "bg-amber" },
  absent: { label: "Absent", icon: XCircle, variant: "danger", dot: "bg-rose" },
  leave: { label: "On leave", icon: UserX, variant: "muted", dot: "bg-muted-foreground" },
};

export default function StudentAttendance() {
  const { data, loading } = useFetch(() => attendanceApi.getMyAttendance(), []);

  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );

  const records = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  const summary = records.reduce(
    (acc, r) => {
      const st = String(r.status || "").toLowerCase();
      if (st === "present" || st === "late" || st === "absent" || st === "leave") acc[st] += 1;
      else acc.other += 1;
      return acc;
    },
    { present: 0, late: 0, absent: 0, leave: 0, other: 0 },
  );
  const total = records.length || 1;

  return (
    <div className="space-y-6">
      <PageHeader title="My Attendance" subtitle="Your daily attendance record, at a glance." />

      {records.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              key: "present",
              label: "Present",
              value: summary.present,
              icon: CheckCircle2,
              cls: "text-success",
              bar: "bg-success",
            },
            {
              key: "late",
              label: "Late",
              value: summary.late,
              icon: Clock3,
              cls: "text-amber",
              bar: "bg-amber",
            },
            {
              key: "absent",
              label: "Absent",
              value: summary.absent,
              icon: XCircle,
              cls: "text-rose",
              bar: "bg-rose",
            },
            {
              key: "leave",
              label: "On leave",
              value: summary.leave,
              icon: UserX,
              cls: "text-muted-foreground",
              bar: "bg-muted-foreground",
            },
          ].map((s) => (
            <Card key={s.key} className="p-4">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl bg-muted/60",
                    s.cls,
                  )}
                >
                  <s.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-2xl font-semibold tabular-nums">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full transition-all duration-700", s.bar)}
                  style={{ width: `${(s.value / total) * 100}%` }}
                />
              </div>
            </Card>
          ))}
        </div>
      )}

      {records.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No attendance records yet"
            description="Once the school starts marking your attendance, your daily record will appear here."
            icon={<CalendarCheck className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {records.map((r) => {
            const meta = STATUS_META[String(r.status || "").toLowerCase()] ?? {
              label: r.status,
              icon: CalendarCheck,
              variant: "muted",
              dot: "bg-muted-foreground",
            };
            return (
              <Card
                key={r.id || r._id}
                className="flex items-center justify-between gap-3 p-4 transition-colors hover:border-primary/20"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted/60",
                      "text-muted-foreground",
                    )}
                  >
                    <meta.icon className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm">
                      {new Date(r.date).toLocaleDateString("en-GB", {
                        weekday: "short",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Check-in: {r.checkInTime || "N/A"}
                    </p>
                  </div>
                </div>
                <Badge variant={meta.variant} dot className="shrink-0">
                  {meta.label}
                </Badge>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
