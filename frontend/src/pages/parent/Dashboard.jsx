import { useMemo } from "react";
import { CalendarCheck, GraduationCap, Wallet, Megaphone } from "lucide-react";
import { Card, StatCard } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { DonutChart } from "@/components/charts/Charts";
import { PageHeader } from "@/components/common/PageHeader";
import { ChildSwitcher } from "@/components/parent/ChildSwitcher";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { useParentChild } from "@/hooks/useParentChild";
import { getClass } from "@/services/classApi";
import { forUser, summarize } from "@/services/attendanceApi";
import { resultsForStudent, reportCardFor } from "@/services/examApi";
import { forStudent as feesForStudent, summarize as summarizeFees } from "@/services/feeApi";
import { forClass as noticesForClass } from "@/services/noticeApi";
import { formatMoney, formatDate } from "@/utils/formatters";

/** Parent dashboard — select a child, see attendance, latest result and fees. */
export default function ParentDashboard() {
  const { user } = useAuth();
  const { children, child, setChildId, loading: childrenLoading } = useParentChild();
  const { data: klass } = useFetch(() => getClass(child?.classId), [child?.classId]);
  const { data: records, loading } = useFetch(
    () => (child ? forUser(child.id) : Promise.resolve({ success: true, data: [], message: "" })),
    [child?.id],
  );
  const { data: results } = useFetch(
    () =>
      child
        ? resultsForStudent(child.id)
        : Promise.resolve({ success: true, data: [], message: "" }),
    [child?.id],
  );
  const { data: fees } = useFetch(
    () =>
      child ? feesForStudent(child.id) : Promise.resolve({ success: true, data: [], message: "" }),
    [child?.id],
  );
  const { data: notices } = useFetch(
    () =>
      child
        ? noticesForClass(child.classId)
        : Promise.resolve({ success: true, data: [], message: "" }),
    [child?.classId],
  );

  const stats = useMemo(() => summarize(records ?? []), [records]);
  const reportCards = results ? reportCardFor(results) : [];
  const latest = reportCards[reportCards.length - 1] ?? null;
  const feeSummary = useMemo(() => summarizeFees(fees ?? []), [fees]);

  const chartData = [
    { name: "Present", value: stats.present, color: "var(--success)" },
    { name: "Late", value: stats.late, color: "var(--warning)" },
    { name: "Absent", value: stats.absent, color: "var(--destructive)" },
  ];

  if (childrenLoading || loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name?.split(" ")[0]}`}
        subtitle={child ? `Viewing ${child.name}'s progress` : "Select a child to get started"}
      />

      <ChildSwitcher children={children} childId={child?.id} setChildId={setChildId} />

      {child && (
        <>
          <Card className="gradient-primary text-primary-foreground">
            <div className="text-xs uppercase tracking-widest text-primary-foreground/80">
              Student overview
            </div>
            <h1 className="font-display text-2xl font-semibold md:text-3xl">{child.name}</h1>
            <div className="text-sm text-primary-foreground/85">
              {klass?.name} · {klass?.section} · Roll No. {child.rollNo}
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <StatCard
              label="Attendance"
              value={`${stats.percentage}%`}
              hint="This month"
              accent="primary"
              icon={<CalendarCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Latest GPA"
              value={latest ? latest.gpa : "—"}
              hint={latest ? latest.examName : "No results yet"}
              accent="teal"
              icon={<GraduationCap className="h-5 w-5" />}
            />
            <StatCard
              label="Fees due"
              value={formatMoney(feeSummary.due)}
              hint={feeSummary.status}
              accent="warning"
              icon={<Wallet className="h-5 w-5" />}
            />
            <StatCard
              label="Notices"
              value={(notices ?? []).length}
              accent="success"
              icon={<Megaphone className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-lg font-semibold">Attendance breakdown</h2>
              <DonutChart data={chartData} colors={chartData.map((d) => d.color)} height={240} />
            </Card>

            <Card>
              <h2 className="font-display text-lg font-semibold">Latest result</h2>
              {latest ? (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{latest.examName}</span>
                    <Badge variant="teal">GPA {latest.gpa}</Badge>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {latest.rows.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between border-t border-border py-2 text-sm"
                      >
                        <span>{r.subject}</span>
                        <span className="flex items-center gap-2">
                          <span className="text-muted-foreground">
                            {r.marks}/{r.maxMarks}
                          </span>
                          <Badge
                            variant={
                              r.percentage >= 60
                                ? "success"
                                : r.percentage >= 40
                                  ? "warning"
                                  : "danger"
                            }
                          >
                            {r.grade}
                          </Badge>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">No results published yet.</p>
              )}
            </Card>
          </div>

          {(notices ?? []).length > 0 && (
            <Card>
              <h2 className="font-display text-lg font-semibold">Latest notices</h2>
              <div className="mt-2 space-y-3">
                {(notices ?? []).slice(0, 3).map((n) => (
                  <div key={n.id} className="border-t border-border pt-3 first:border-0 first:pt-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{n.title}</span>
                      <Badge variant="muted">{formatDate(n.postedAt)}</Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
