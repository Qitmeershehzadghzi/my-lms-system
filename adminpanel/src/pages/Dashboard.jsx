/** Dashboard — institute-wide KPIs, attendance & fee charts and recent activity. */
import { Banknote, CalendarCheck, GraduationCap, School, Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Loader } from "@/components/common/Loader";
import { ActivityFeed } from "@/components/common/ActivityFeed";
import { ComparisonBarChart, StatusDonutChart, TrendLineChart } from "@/components/charts/Charts";
import { useFetch } from "@/hooks/useFetch";
import { attendanceApi } from "@/services/attendanceApi";
import { contentApi } from "@/services/contentApi";
import { feeApi } from "@/services/feeApi";
import { formatMoney } from "@/utils/formatters";
/** Simple line chart wrapper for fee amounts over time. */
function FeeTrendChart({ data }) {
  return <TrendLineChart data={data} yKey="amount" />;
}
export function Dashboard() {
  const { data: stats, loading } = useFetch(() => attendanceApi.getDashboardStats(), []);
  const { data: trend } = useFetch(() => attendanceApi.getWeeklyTrend(7), []);
  const { data: comparison } = useFetch(() => attendanceApi.getClassComparison(), []);
  const { data: breakdown } = useFetch(() => attendanceApi.getStatusBreakdown(), []);
  const { data: activity } = useFetch(() => attendanceApi.getRecentActivity(), []);
  const { data: pending } = useFetch(() => contentApi.getContent({ approval: "pending" }), []);
  const { data: feeTrend } = useFetch(() => feeApi.getCollectionTrend(7), []);
  const todayFees = feeTrend?.[feeTrend.length - 1]?.amount ?? 0;
  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="School-wide overview of attendance, people, fees and learning content."
      />

      {loading || !stats ? (
        <Loader label="Loading school statistics…" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total students"
            value={stats.totalStudents}
            icon={GraduationCap}
            note="Enrolled across all classes"
          />
          <StatCard
            label="Total teachers"
            value={stats.totalTeachers}
            icon={Users}
            note={`${stats.totalStaff} support staff`}
          />
          <StatCard
            label="Total classes"
            value={stats.totalClasses}
            icon={School}
            tone="teal"
            note="Active sections"
          />
          <StatCard
            label="Today's attendance"
            value={`${stats.todayAttendancePct}%`}
            icon={CalendarCheck}
            tone="teal"
            note={`${stats.todayScans} student records today`}
          />
          <StatCard
            label="Today's fee collected"
            value={formatMoney(todayFees)}
            icon={Banknote}
            note="Across all terms"
          />
        </div>
      )}

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <section className="surface-card p-5 xl:col-span-2">
          <h2 className="font-display text-xl font-semibold">Weekly attendance trend</h2>
          <p className="mb-3 text-sm text-muted-foreground">Daily student attendance percentage.</p>
          {trend ? <TrendLineChart data={trend} /> : <Loader />}
        </section>

        <section className="surface-card p-5">
          <h2 className="font-display text-xl font-semibold">Status split</h2>
          <p className="mb-3 text-sm text-muted-foreground">All recorded scans (30 days).</p>
          {breakdown ? <StatusDonutChart data={breakdown} /> : <Loader />}
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="surface-card p-5 xl:col-span-2">
          <h2 className="font-display text-xl font-semibold">Fee collection trend</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Daily payments received across terms.
          </p>
          {feeTrend ? <FeeTrendChart data={feeTrend} /> : <Loader />}
        </section>

        <section className="surface-card p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-xl font-semibold">Recent activity</h2>
            {pending ? (
              <span className="text-xs text-muted-foreground">
                {pending.length} awaiting approval
              </span>
            ) : null}
          </div>
          {activity ? <ActivityFeed items={activity} /> : <Loader />}
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-1">
        <section className="surface-card p-5">
          <h2 className="font-display text-xl font-semibold">Attendance by class</h2>
          <p className="mb-3 text-sm text-muted-foreground">Average presence rate per section.</p>
          {comparison ? <ComparisonBarChart data={comparison} /> : <Loader />}
        </section>
      </div>
    </div>
  );
}
