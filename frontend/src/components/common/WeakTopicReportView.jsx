import { Sparkles, Lightbulb, Languages, TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Badge } from "@/components/common/Badge";
import { cn } from "@/lib/utils";

const LEVEL_META = {
  strong: { label: "Strong", badge: "success" },
  good: { label: "Good", badge: "primary" },
  weak: { label: "Weak", badge: "warning" },
  critical: { label: "Critical", badge: "danger" },
};

const barColor = (pct) =>
  pct >= 80 ? "bg-success" : pct >= 60 ? "bg-primary" : pct >= 40 ? "bg-amber" : "bg-rose";

/**
 * Renders a single WeakTopicReport payload (from GET /weak-topics/*).
 * Shared by the student and parent portals.
 */
export function WeakTopicReportView({ report }) {
  if (!report) return null;

  const overallMeta = LEVEL_META[report.overall?.level] ?? LEVEL_META.good;
  const subjects = Array.isArray(report.subjects) ? report.subjects : [];
  const recommendations = Array.isArray(report.recommendations) ? report.recommendations : [];
  const urSummary = report.summary?.ur || "";
  const enSummary = report.summary?.en || "";

  return (
    <div className="space-y-6">
      {/* Overall performance */}
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex size-20 shrink-0 items-center justify-center">
          <svg viewBox="0 0 36 36" className="size-20 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="4" className="stroke-muted" />
            <circle
              cx="18"
              cy="18"
              r="15.5"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={`${report.overall?.percentage ?? 0} 100`}
              className={cn(
                "transition-all duration-700",
                barColor(report.overall?.percentage ?? 0),
              )}
            />
          </svg>
          <span className="absolute font-display text-lg font-bold tabular-nums">
            {Math.round(report.overall?.percentage ?? 0)}%
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold">Overall Performance</h2>
            <Badge variant={overallMeta.badge}>{overallMeta.label}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Based on {subjects.length} subject{subjects.length === 1 ? "" : "s"} across the recorded
            exams, compared against the class average.
          </p>
        </div>
      </Card>

      {/* Subject breakdown */}
      <Card>
        <h3 className="font-display text-lg font-semibold">Subject-wise Analysis</h3>
        <div className="mt-4 space-y-4">
          {subjects.map((s) => {
            const meta = LEVEL_META[s.level] ?? LEVEL_META.good;
            const hasClassAvg = s.classAverage !== null && s.classAverage !== undefined;
            const gap = typeof s.gap === "number" ? s.gap : null;
            return (
              <div key={s.subject} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm font-medium">{s.subject}</p>
                    <Badge variant={meta.badge} className="shrink-0">
                      {meta.label}
                    </Badge>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-sm">
                    {hasClassAvg && (
                      <span className="hidden text-xs text-muted-foreground sm:inline">
                        Class avg {s.classAverage}%
                      </span>
                    )}
                    <span className="font-semibold tabular-nums">{s.percentage}%</span>
                  </div>
                </div>
                <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-700",
                      barColor(s.percentage),
                    )}
                    style={{ width: `${Math.min(100, Math.max(0, s.percentage))}%` }}
                  />
                  {hasClassAvg && (
                    <span
                      className="absolute top-[-3px] h-[16px] w-0.5 rounded bg-foreground/70"
                      style={{ left: `${Math.min(100, Math.max(0, s.classAverage))}%` }}
                      title={`Class average ${s.classAverage}%`}
                    />
                  )}
                </div>
                {gap !== null && (
                  <p
                    className={cn(
                      "flex items-center gap-1 text-xs",
                      gap >= 0 ? "text-success" : "text-muted-foreground",
                    )}
                  >
                    {gap >= 0 ? (
                      <TrendingUp className="size-3" />
                    ) : (
                      <TrendingDown className="size-3" />
                    )}
                    {gap >= 0
                      ? `${gap}% above class average`
                      : `${Math.abs(gap)}% below class average`}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* AI summary */}
      {(enSummary || urSummary) && (
        <Card className="border-primary/25 bg-gradient-to-br from-primary-soft/60 to-violet-soft/40">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h3 className="font-display text-lg font-semibold">AI Summary</h3>
          </div>
          {enSummary && <p className="mt-3 text-sm leading-relaxed">{enSummary}</p>}
          {urSummary && (
            <p
              className="mt-3 rounded-xl bg-card/70 p-3 text-right text-sm leading-loose"
              dir="rtl"
              lang="ur"
            >
              {urSummary}
            </p>
          )}
        </Card>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card>
          <div className="flex items-center gap-2">
            <Lightbulb className="size-4 text-amber" />
            <h3 className="font-display text-lg font-semibold">What to do next</h3>
          </div>
          <ul className="mt-3 space-y-2">
            {recommendations.map((r, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
                  {i + 1}
                </span>
                <span className="text-foreground/90">{r}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {!urSummary && !enSummary && recommendations.length === 0 && (
        <Card>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Languages className="size-4" /> No summary available for this report.
          </p>
        </Card>
      )}
    </div>
  );
}
