import { CalendarCheck, CheckCircle2, XCircle, Clock3, UserX, Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { attendanceApi } from "@/services/attendanceApi";
import { cn } from "@/lib/utils";

const STATUS_META = {
  present: { label: "Present", icon: CheckCircle2, variant: "success" },
  late: { label: "Late", icon: Clock3, variant: "warning" },
  absent: { label: "Absent", icon: XCircle, variant: "danger" },
  leave: { label: "On leave", icon: UserX, variant: "muted" },
};

export default function ParentChildAttendance() {
  const { user } = useAuth();
  const firstChildId = user?.childrenIds?.[0] || user?.children?.[0]?.id;

  const { data, loading } = useFetch(
    () =>
      firstChildId ? attendanceApi.getChildAttendance(firstChildId) : Promise.resolve({ data: [] }),
    [firstChildId],
  );

  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-2xl" />
        ))}
      </div>
    );

  const records = Array.isArray(data?.data) ? data.data : [];

  if (!firstChildId) {
    return (
      <div className="space-y-6">
        <PageHeader title="Child Attendance" subtitle="Your child's daily attendance record." />
        <Card className="p-0">
          <EmptyState
            title="No child linked yet"
            description="Contact the school office to link your child to this parent account."
            icon={<Users className="size-6" />}
          />
        </Card>
      </div>
    );
  }

  const summary = records.reduce(
    (acc, r) => {
      const st = String(r.status || "").toLowerCase();
      if (st === "present" || st === "late" || st === "absent" || st === "leave") acc[st] += 1;
      return acc;
    },
    { present: 0, late: 0, absent: 0, leave: 0 },
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Child Attendance" subtitle="Your child's daily attendance record." />

      {records.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              key: "present",
              label: "Present",
              value: summary.present,
              icon: CheckCircle2,
              cls: "text-success",
            },
            { key: "late", label: "Late", value: summary.late, icon: Clock3, cls: "text-amber" },
            {
              key: "absent",
              label: "Absent",
              value: summary.absent,
              icon: XCircle,
              cls: "text-rose",
            },
            {
              key: "leave",
              label: "On leave",
              value: summary.leave,
              icon: UserX,
              cls: "text-muted-foreground",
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
                <div>
                  <p className="font-display text-2xl font-semibold tabular-nums">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {records.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No attendance records yet"
            description="Once your child's attendance is marked, the daily record will appear here."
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
            };
            return (
              <Card
                key={r.id || r._id}
                className="flex items-center justify-between gap-3 p-4 transition-colors hover:border-primary/20"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted/60 text-muted-foreground">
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
