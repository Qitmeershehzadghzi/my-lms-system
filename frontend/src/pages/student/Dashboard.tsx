import { useMemo } from "react";
import { CalendarCheck, CheckCircle2, Clock, XCircle } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forUser, summarize } from "@/services/attendanceApi";
import { classesForTeacher, getClass } from "@/services/classApi";
import { formatDate } from "@/utils/formatters";

/** Student dashboard – welcome, attendance stats, today status, upcoming classes. */
export default function StudentDashboard() {
  const { user } = useAuth();
  const { data: records, loading } = useFetch(() => forUser(user!.id), [user?.id]);
  const { data: klass } = useFetch(() => getClass(user!.classId!), [user?.classId]);

  const stats = useMemo(() => summarize(records ?? []), [records]);
  const today = new Date().toISOString().slice(0, 10);
  const todayRec = records?.find((r) => r.date === today);

  const chartData = [
    { name: "Present", value: stats.present, color: "var(--success)" },
    { name: "Late", value: stats.late, color: "var(--warning)" },
    { name: "Absent", value: stats.absent, color: "var(--destructive)" },
  ];

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <Card className="gradient-primary text-primary-foreground">
        <div className="flex flex-col gap-1">
          <div className="text-xs uppercase tracking-widest text-primary-foreground/80">Assalamu Alaikum</div>
          <h1 className="font-display text-2xl font-semibold md:text-3xl">{user?.name}</h1>
          <div className="text-sm text-primary-foreground/85">
            {klass?.name} · Roll No. {user?.rollNo}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Attendance" value={`${stats.percentage}%`} hint="This month" accent="primary" icon={<CalendarCheck className="h-5 w-5" />} />
        <StatCard label="Present" value={stats.present} accent="success" icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard label="Late" value={stats.late} accent="warning" icon={<Clock className="h-5 w-5" />} />
        <StatCard label="Absent" value={stats.absent} accent="danger" icon={<XCircle className="h-5 w-5" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="font-display text-lg font-semibold">This Month at a Glance</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={3}>
                  {chartData.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-semibold">Today</h2>
          <div className="mt-3 text-sm text-muted-foreground">{formatDate(today)}</div>
          <div className="mt-4">
            {todayRec ? (
              <Badge variant={todayRec.status === "present" ? "success" : todayRec.status === "late" ? "warning" : "danger"}>
                Marked · {todayRec.status}
              </Badge>
            ) : (
              <Badge variant="muted">Not marked yet</Badge>
            )}
          </div>
          <div className="mt-6">
            <h3 className="text-sm font-semibold text-foreground">Upcoming Class</h3>
            <div className="mt-2 rounded-lg border border-border p-3">
              <div className="text-sm font-medium">{klass?.name}</div>
              <div className="text-xs text-muted-foreground">{klass?.schedule}</div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
