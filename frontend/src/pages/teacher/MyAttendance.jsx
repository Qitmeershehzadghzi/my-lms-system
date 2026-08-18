import { CalendarCheck, CalendarOff } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { staffApi } from "@/services/staffApi";

const STATUS_META = {
  approved: { variant: "success", label: "Approved" },
  rejected: { variant: "danger", label: "Rejected" },
  pending: { variant: "warning", label: "Pending" },
};

const fmt = (d) => {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

export default function TeacherMyAttendance() {
  const { data, loading } = useFetch(() => staffApi.getLeaves(), []);

  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    );

  const leaves = Array.isArray(data?.data) ? data.data : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance & Leaves"
        subtitle="Your submitted leave applications and their status."
      />

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-semibold">Leave applications</h2>
          <Badge variant="muted" className="ml-auto">
            {leaves.length} submitted
          </Badge>
        </div>

        {leaves.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              title="No leave applications"
              description="Leave you apply for will appear here with its approval status."
              icon={<CalendarOff className="size-6" />}
            />
          </Card>
        ) : (
          leaves.map((l) => {
            const meta = STATUS_META[l.status] ?? { variant: "muted", label: l.status };
            return (
              <Card
                key={l.id || l._id}
                className="flex flex-col gap-3 p-5 transition-all duration-200 hover:border-primary/25 hover:shadow-lift sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <CalendarCheck className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold">{l.leaveType}</p>
                    <p className="text-xs text-muted-foreground">
                      {fmt(l.startDate)} – {fmt(l.endDate)}
                    </p>
                    {l.reason && (
                      <p className="mt-1 text-sm text-muted-foreground">Reason: {l.reason}</p>
                    )}
                  </div>
                </div>
                <Badge variant={meta.variant} dot className="shrink-0">
                  {meta.label}
                </Badge>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
