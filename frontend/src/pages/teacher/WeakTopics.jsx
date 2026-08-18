import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Send, School, GraduationCap, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/ui/button";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { weakTopicApi } from "@/services/weakTopicApi";
import { cn } from "@/lib/utils";

const LEVEL_META = {
  strong: { label: "Strong", badge: "success" },
  good: { label: "Good", badge: "primary" },
  weak: { label: "Weak", badge: "warning" },
  critical: { label: "Critical", badge: "danger" },
};

export default function TeacherWeakTopics() {
  const { data: classesData, loading: classesLoading } = useFetch(() => classApi.getClasses(), []);
  const classes = Array.isArray(classesData?.data)
    ? classesData.data
    : Array.isArray(classesData)
      ? classesData
      : [];

  const [classId, setClassId] = useState("");

  const {
    data: overviewData,
    loading: overviewLoading,
    refetch,
  } = useFetch(
    () => (classId ? weakTopicApi.getClassOverview(classId) : Promise.resolve({ data: null })),
    [classId],
  );

  const [generating, setGenerating] = useState("");

  const overview = classId ? (overviewData?.data ?? null) : null;
  const students = overview?.students ?? [];
  const subjects = overview?.subjects ?? [];

  const handleGenerate = async (studentId, studentName) => {
    setGenerating(studentId);
    const res = await weakTopicApi.generateReport(studentId, { notify: true });
    setGenerating("");
    if (res.success) {
      const whatsapp = res.data?.notifications?.find((n) => n.channel === "whatsapp");
      const email = res.data?.notifications?.find((n) => n.channel === "email");
      const delivered =
        whatsapp?.status === "sent" || (whatsapp?.status === "skipped" && email?.status === "sent");
      toast.success(
        delivered
          ? `Report for ${studentName} generated & sent to parent`
          : `Report for ${studentName} generated (parent notification: ${whatsapp?.status === "not_configured" ? "WhatsApp not configured — email used" : "queued"})`,
      );
      refetch();
    } else {
      toast.error(res.message || "Failed to generate report");
    }
  };

  if (classesLoading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full rounded-2xl" />
        ))}
      </div>
    );

  if (classes.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Weak-Topic Reports"
          subtitle="AI analysis of your classes' exam performance."
        />
        <Card className="p-0">
          <EmptyState
            title="No classes assigned yet"
            description="Once you are assigned classes, you can analyze exam results and generate weak-topic reports for students."
            icon={<School className="size-6" />}
          />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="AI Analysis"
        title="Weak-Topic Reports"
        subtitle="See where your class struggles, and send parents a simple Urdu/English report."
        actions={
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">Class</span>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-sm outline-none focus:ring-1 focus:ring-ring cursor-pointer"
            >
              <option value="">Select class…</option>
              {classes.map((c) => (
                <option key={c.id || c._id} value={c.id || c._id}>
                  {c.name} (Grade {c.grade}-{c.section})
                </option>
              ))}
            </select>
          </label>
        }
      />

      {!classId ? (
        <Card className="p-0">
          <EmptyState
            title="Pick a class to analyze"
            description="Select a class above to see the AI weakness overview and generate parent reports."
            icon={<GraduationCap className="size-6" />}
          />
        </Card>
      ) : overviewLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : students.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No exam results in this class"
            description="Enter marks for this class first (Enter Marks), then the weakness analysis will populate here."
            icon={<AlertTriangle className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Class-level weakest subjects */}
          <Card>
            <h3 className="font-display text-lg font-semibold">Class-level weakness</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {subjects.map((s) => (
                <div key={s.subject} className="rounded-xl border border-border bg-muted/30 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{s.subject}</p>
                    <Badge
                      variant={s.average < 40 ? "danger" : s.average < 60 ? "warning" : "success"}
                    >
                      {s.average}% avg
                    </Badge>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        s.average < 40 ? "bg-rose" : s.average < 60 ? "bg-amber" : "bg-success",
                      )}
                      style={{ width: `${Math.min(100, Math.max(0, s.average))}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {s.weakCount} student{s.weakCount === 1 ? "" : "s"} weak in this subject
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {/* Students sorted weakest-first */}
          <Card>
            <h3 className="font-display text-lg font-semibold">Students — weakest first</h3>
            <div className="mt-4 space-y-3">
              {students.map((st) => {
                const meta = LEVEL_META[st.overallLevel] ?? LEVEL_META.good;
                return (
                  <div
                    key={st.id}
                    className="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">{st.name}</p>
                        {st.grNumber && (
                          <span className="font-mono text-xs text-muted-foreground">
                            {st.grNumber}
                          </span>
                        )}
                        {st.overallPercentage !== null && (
                          <Badge variant={meta.badge}>
                            {st.overallPercentage}% · {meta.label}
                          </Badge>
                        )}
                      </div>
                      {st.weakSubjects.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {st.weakSubjects.map((w) => (
                            <Badge key={w.subject} variant="warning">
                              {w.subject} {w.percentage}%
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">No weak areas detected</p>
                      )}
                    </div>
                    <Button
                      size="sm"
                      variant={st.weakSubjects.length > 0 ? "default" : "outline"}
                      onClick={() => handleGenerate(st.id, st.name)}
                      disabled={generating === st.id}
                    >
                      {generating === st.id ? (
                        <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      ) : (
                        <Send className="size-3.5" />
                      )}
                      {st.weakSubjects.length > 0 ? "Generate & notify parent" : "Generate report"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>

          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" />
            Reports are generated with AI (English + simple Urdu) and sent to the parent by email,
            and by WhatsApp once the school connects a WhatsApp Business number.
          </p>
        </div>
      )}
    </div>
  );
}
