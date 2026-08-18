import { Trophy, Award, MessageSquareQuote, Users, FileDown } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";
import { cn } from "@/lib/utils";

const pctOf = (r) => {
  const max = Number(r.maxMarks);
  const got = Number(r.marksObtained);
  if (!max || Number.isNaN(max)) return 0;
  return Math.max(0, Math.min(100, Math.round((got / max) * 100)));
};

export default function ParentChildResults() {
  const { user } = useAuth();
  const firstChildId = user?.childrenIds?.[0] || user?.children?.[0]?.id;

  const { data, loading } = useFetch(
    () => (firstChildId ? examApi.getChildResults(firstChildId) : Promise.resolve({ data: [] })),
    [firstChildId],
  );

  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
    );

  const results = Array.isArray(data?.data) ? data.data : [];

  if (!firstChildId) {
    return (
      <div className="space-y-6">
        <PageHeader title="Child Results" subtitle="Your child's exam grades." />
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

  const reportPdfUrl = examApi.getReportCardPdfUrl(firstChildId);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Child Results & Progress Report"
        subtitle="Your child's exam grades and official Urdu-ready result card."
        actions={
          results.length > 0 && (
            <a
              href={reportPdfUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition shadow-sm"
            >
              <FileDown className="size-4" /> Download Official Report Card (PDF)
            </a>
          )
        }
      />

      {results.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No results published yet"
            description="When the school publishes exam results, grades and scores will appear here."
            icon={<Trophy className="size-6" />}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((res) => {
            const pct = pctOf(res);
            return (
              <Card
                key={res.id || res._id}
                className="p-5 transition-all duration-200 hover:border-primary/25 hover:shadow-lift"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {res.examId?.title || "Exam"}
                    </p>
                    <p className="mt-0.5 font-display text-lg font-semibold">{res.subject}</p>
                  </div>
                  <Badge variant="primary" className="shrink-0">
                    <Award className="size-3" /> Grade {res.grade}
                  </Badge>
                </div>

                <div className="mt-4 flex items-center gap-3">
                  <span className="font-mono text-sm font-bold tabular-nums">
                    {res.marksObtained}{" "}
                    <span className="font-normal text-muted-foreground">/ {res.maxMarks}</span>
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-700",
                        pct >= 80
                          ? "bg-success"
                          : pct >= 60
                            ? "bg-primary"
                            : pct >= 40
                              ? "bg-amber"
                              : "bg-rose",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                    {pct}%
                  </span>
                </div>

                {res.remarks && (
                  <p className="mt-3 flex items-start gap-2 rounded-lg bg-muted/50 p-2.5 text-xs text-muted-foreground">
                    <MessageSquareQuote className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    {res.remarks}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
