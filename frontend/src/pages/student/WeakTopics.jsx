import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { WeakTopicReportView } from "@/components/common/WeakTopicReportView";
import { useFetch } from "@/hooks/useFetch";
import { weakTopicApi } from "@/services/weakTopicApi";

export default function StudentWeakTopics() {
  const { data, loading } = useFetch(() => weakTopicApi.getMyReport(), []);

  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
    );

  const report = data?.data ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AI Analysis"
        title="My Weak-Topic Report"
        subtitle="Your performance compared with your class, with simple revision guidance."
      />

      {!report ? (
        <Card className="p-0">
          <EmptyState
            title="No report generated yet"
            description="Once your teacher generates a weak-topic report after an exam, your strengths and areas needing revision will appear here."
            icon={<Sparkles className="size-6" />}
          />
        </Card>
      ) : (
        <WeakTopicReportView report={report} />
      )}
    </div>
  );
}
