import { useMemo, useState } from "react";
import { Sparkles, Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { WeakTopicReportView } from "@/components/common/WeakTopicReportView";
import { useFetch } from "@/hooks/useFetch";
import { getDashboard } from "@/services/dashboardApi";
import { weakTopicApi } from "@/services/weakTopicApi";

export default function ParentChildWeakTopics() {
  const { data: dash, loading: dashLoading } = useFetch(() => getDashboard(), []);
  const children = useMemo(() => {
    const list = dash?.data?.lists?.children;
    return Array.isArray(list) ? list : [];
  }, [dash]);

  const [selectedId, setSelectedId] = useState("");
  const childId = selectedId || children[0]?.id || "";

  const { data: reportData, loading: reportLoading } = useFetch(
    () => (childId ? weakTopicApi.getChildReport(childId) : Promise.resolve({ data: null })),
    [childId],
  );

  if (dashLoading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
    );

  const report = reportData?.data ?? null;
  const selectedChild = children.find((c) => c.id === childId);

  if (children.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Child Weak-Topic Report"
          subtitle="AI analysis of your child's exam performance."
        />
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

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AI Analysis"
        title="Child Weak-Topic Report"
        subtitle="Where your child is strong, where they need revision — compared with the class."
        actions={
          children.length > 1 ? (
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="hidden sm:inline">Child</span>
              <select
                value={childId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus:ring-1 focus:ring-ring cursor-pointer"
              >
                {children.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          ) : undefined
        }
      />

      {reportLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : !report ? (
        <Card className="p-0">
          <EmptyState
            title="No report generated yet"
            description={
              selectedChild
                ? `No weak-topic report has been generated for ${selectedChild.name} yet. The school generates it after exams — and you'll get it on WhatsApp when configured.`
                : "No weak-topic report has been generated yet."
            }
            icon={<Sparkles className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Report for
              </p>
              <p className="mt-0.5 font-display text-lg font-semibold">
                {selectedChild?.name || report.studentId?.name || "Student"}
              </p>
            </div>
            {selectedChild?.grNumber && (
              <p className="font-mono text-sm text-muted-foreground">GR {selectedChild.grNumber}</p>
            )}
          </Card>
          <WeakTopicReportView report={report} />
        </div>
      )}
    </div>
  );
}
