import { useMemo } from "react";
import { Users, CheckCircle2, Clock, XCircle } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { attendance, students } from "@/utils/mockData";

/** Teacher dashboard – class assignments and today's attendance overview. */
export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data: myClasses, loading } = useFetch(() => classesForTeacher(user!.id), [user?.id]);
  const today = new Date().toISOString().slice(0, 10);

  const summary = useMemo(() => {
    const cls = myClasses ?? [];
    const totalStudents = cls.reduce((sum, c) => sum + c.studentIds.length, 0);
    const rows = cls.map((c) => {
      const recs = attendance.filter((a) => a.date === today && c.studentIds.includes(a.userId));
      return {
        name: c.name,
        present: recs.filter((r) => r.status === "present").length,
        late: recs.filter((r) => r.status === "late").length,
        absent: recs.filter((r) => r.status === "absent").length,
      };
    });
    return { totalStudents, rows };
  }, [myClasses, today]);

  const totals = summary.rows.reduce(
    (acc, r) => ({ present: acc.present + r.present, late: acc.late + r.late, absent: acc.absent + r.absent }),
    { present: 0, late: 0, absent: 0 },
  );

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <Card className="gradient-primary text-primary-foreground">
        <div className="text-xs uppercase tracking-widest opacity-80">Assalamu Alaikum</div>
        <h1 className="font-display text-2xl font-semibold md:text-3xl">{user?.name}</h1>
        <div className="text-sm opacity-90">Subject: {user?.subject} · {myClasses?.length ?? 0} class{myClasses?.length === 1 ? "" : "es"}</div>
      </Card>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard label="Students" value={summary.totalStudents} accent="primary" icon={<Users className="h-5 w-5" />} />
        <StatCard label="Present today" value={totals.present} accent="success" icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard label="Late today" value={totals.late} accent="warning" icon={<Clock className="h-5 w-5" />} />
        <StatCard label="Absent today" value={totals.absent} accent="danger" icon={<XCircle className="h-5 w-5" />} />
      </div>

      <Card>
        <h2 className="font-display text-lg font-semibold">Today by class</h2>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary.rows}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={12} />
              <YAxis stroke="var(--muted-foreground)" fontSize={12} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 8 }} />
              <Bar dataKey="present" stackId="a" fill="var(--success)" radius={[0, 0, 0, 0]} />
              <Bar dataKey="late" stackId="a" fill="var(--warning)" />
              <Bar dataKey="absent" stackId="a" fill="var(--destructive)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {(myClasses ?? []).map((c) => (
          <Card key={c.id}>
            <div className="text-xs uppercase tracking-wider text-muted-foreground">{c.level}</div>
            <div className="mt-1 font-display text-lg font-semibold">{c.name}</div>
            <div className="mt-2 text-sm text-muted-foreground">{c.schedule}</div>
            <div className="mt-3 flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-primary" /> {c.studentIds.length} students
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
