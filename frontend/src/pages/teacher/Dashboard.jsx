import { useMemo } from "react";
import { Users, CheckCircle2, Clock, XCircle, BookOpen, ClipboardList } from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { BarChart } from "@/components/charts/Charts";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { todayForTeacher } from "@/services/timetableApi";
import { pendingCountFor } from "@/services/homeworkApi";
import { attendance, students } from "@/utils/mockData";

/** Teacher dashboard — assigned classes, today's schedule and quick stats. */
export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data: myClasses, loading } = useFetch(() => classesForTeacher(user.id), [user?.id]);
  const { data: today } = useFetch(() => todayForTeacher(user.id), [user?.id]);
  const { data: pending } = useFetch(() => pendingCountFor(user.id), [user?.id]);
  const todayStr = new Date().toISOString().slice(0, 10);

  const summary = useMemo(() => {
    const cls = myClasses ?? [];
    const totalStudents = cls.reduce((sum, c) => sum + c.studentIds.length, 0);
    const rows = cls.map((c) => {
      const roster = students.filter((s) => c.studentIds.includes(s.id));
      const recs = attendance.filter((a) => a.date === todayStr && c.studentIds.includes(a.userId));
      return {
        name: c.name,
        present: recs.filter((r) => r.status === "present").length,
        late: recs.filter((r) => r.status === "late").length,
        absent: recs.filter((r) => r.status === "absent").length,
        total: roster.length,
      };
    });
    return { totalStudents, rows };
  }, [myClasses, todayStr]);

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <Card className="gradient-primary text-primary-foreground">
        <div className="text-xs uppercase tracking-widest text-primary-foreground/80">
          Welcome back
        </div>
        <h1 className="font-display text-2xl font-semibold md:text-3xl">{user?.name}</h1>
        <div className="text-sm text-primary-foreground/90">
          {user?.subject} · {myClasses?.length ?? 0} class
          {(myClasses?.length ?? 0) === 1 ? "" : "es"} assigned
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Classes"
          value={myClasses?.length ?? 0}
          accent="primary"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Students"
          value={summary.totalStudents}
          accent="teal"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Pending submissions"
          value={pending ?? 0}
          accent="warning"
          icon={<ClipboardList className="h-5 w-5" />}
        />
        <StatCard
          label="Periods today"
          value={today?.length ?? 0}
          accent="success"
          icon={<Clock className="h-5 w-5" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">Today by class</h2>
          <BarChart
            data={summary.rows}
            series={[
              { key: "present", name: "Present", color: "var(--success)", stackId: "a" },
              { key: "late", name: "Late", color: "var(--warning)", stackId: "a" },
              {
                key: "absent",
                name: "Absent",
                color: "var(--destructive)",
                stackId: "a",
                isTop: true,
              },
            ]}
          />
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold">Today's Schedule</h2>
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
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {summary.rows.map((r) => (
          <Card key={r.name}>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">{r.name}</div>
            <div className="mt-2 flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-primary" /> {r.total} students
            </div>
            <div className="mt-3 flex gap-2 text-xs">
              <span className="flex items-center gap-1 text-success">
                <CheckCircle2 className="h-3.5 w-3.5" /> {r.present}
              </span>
              <span className="flex items-center gap-1 text-[color:var(--warning)]">
                <Clock className="h-3.5 w-3.5" /> {r.late}
              </span>
              <span className="flex items-center gap-1 text-destructive">
                <XCircle className="h-3.5 w-3.5" /> {r.absent}
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
