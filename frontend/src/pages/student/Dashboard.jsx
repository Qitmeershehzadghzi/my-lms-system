import { useMemo } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  XCircle,
  ClipboardList,
  Megaphone,
} from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { DonutChart } from "@/components/charts/Charts";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forUser, summarize } from "@/services/attendanceApi";
import { getClass } from "@/services/classApi";
import { todayForClass } from "@/services/timetableApi";
import { forStudent as homeworkForStudent } from "@/services/homeworkApi";
import { forClass as noticesForClass } from "@/services/noticeApi";
import { formatDate } from "@/utils/formatters";

/** Student dashboard — welcome banner, attendance stats, today's schedule, homework + notices. */
export default function StudentDashboard() {
  const { user } = useAuth();
  const { data: records, loading } = useFetch(() => forUser(user.id), [user?.id]);
  const { data: klass } = useFetch(() => getClass(user.classId), [user?.classId]);
  const { data: today } = useFetch(() => todayForClass(user.classId), [user?.classId]);
  const { data: homework } = useFetch(() => homeworkForStudent(user.id), [user?.id]);
  const { data: notices } = useFetch(() => noticesForClass(user.classId), [user?.classId]);

  const stats = useMemo(() => summarize(records ?? []), [records]);
  const pendingHomework = useMemo(
    () => (homework ?? []).filter((h) => h.mySubmission?.status === "pending").length,
    [homework],
  );
  const latestNotice = (notices ?? [])[0] ?? null;

  const chartData = [
    { name: "Present", value: stats.present, color: "var(--success)" },
    { name: "Late", value: stats.late, color: "var(--warning)" },
    { name: "Absent", value: stats.absent, color: "var(--destructive)" },
  ];
  const chartColors = chartData.map((d) => d.color);

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <Card className="gradient-primary text-primary-foreground">
        <div className="flex flex-col gap-1">
          <div className="text-xs uppercase tracking-widest text-primary-foreground/80">
            Welcome back
          </div>
          <h1 className="font-display text-2xl font-semibold md:text-3xl">{user?.name}</h1>
          <div className="text-sm text-primary-foreground/85">
            {klass?.name} · {klass?.section} · Roll No. {user?.rollNo}
          </div>
        </div>
      </Card>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Attendance"
          value={`${stats.percentage}%`}
          hint="This month"
          accent="primary"
          icon={<CalendarCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Present"
          value={stats.present}
          accent="success"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label="Late"
          value={stats.late}
          accent="warning"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Absent"
          value={stats.absent}
          accent="danger"
          icon={<XCircle className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Attendance donut */}
        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">This Month at a Glance</h2>
          <DonutChart
            data={chartData}
            colors={chartColors}
            centerLabel={{ value: `${stats.percentage}%`, label: "attendance" }}
          />
        </Card>

        {/* Today + homework + notice */}
        <div className="space-y-6">
          <Card>
            <h2 className="font-display text-lg font-semibold">Today's Schedule</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {formatDate(new Date().toISOString().slice(0, 10))}
            </p>
            <div className="mt-3 space-y-2">
              {(today ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">No classes today.</p>
              )}
              {(today ?? []).map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center gap-3 rounded-lg border border-border p-2.5"
                >
                  <span className="w-20 shrink-0 text-xs font-semibold text-primary">
                    {slot.start}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{slot.subject}</div>
                    <div className="truncate text-xs text-muted-foreground">{slot.room}</div>
                  </div>
                  <Badge variant="muted">{slot.end}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-2xl font-semibold">{pendingHomework}</div>
              <div className="text-xs text-muted-foreground">Pending homework</div>
            </div>
          </Card>

          {latestNotice && (
            <Card>
              <div className="flex items-center gap-2 text-primary">
                <Megaphone className="h-4 w-4" />
                <h2 className="font-display text-sm font-semibold">Latest Notice</h2>
              </div>
              <div className="mt-2 text-sm font-medium">{latestNotice.title}</div>
              <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{latestNotice.body}</p>
              <div className="mt-2 text-[11px] text-muted-foreground">
                {formatDate(latestNotice.postedAt)}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
