import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabs } from "@/components/common/Tabs";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { resultsForStudent, reportCardFor } from "@/services/examApi";
import { formatDate } from "@/utils/formatters";

/** Student exam results — per-exam report cards with auto-calculated GPA. */
export default function ExamResults() {
  const { user } = useAuth();
  const { data: rows, loading } = useFetch(() => resultsForStudent(user.id), [user?.id]);
  const reportCards = rows ? reportCardFor(rows) : [];
  const [tab, setTab] = useState(reportCards[0]?.examId ?? "");

  if (loading) return <Loader />;

  if (reportCards.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title="Exam Results" subtitle="Your subject-wise marks and report cards." />
        <EmptyState
          title="No results yet"
          description="Results will appear after each examination."
          icon={<GraduationCap className="h-8 w-8" />}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Exam Results" subtitle="Subject-wise marks and auto-calculated GPA." />

      <Tabs
        value={tab || reportCards[0].examId}
        onValueChange={setTab}
        items={reportCards.map((card) => ({
          value: card.examId,
          label: card.examName.replace(" Examination", ""),
          content: (
            <div className="space-y-4">
              <Card className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold">{card.examName}</h2>
                  <p className="text-xs text-muted-foreground">
                    {card.examTerm} · {formatDate(card.examDate)}
                  </p>
                </div>
                <div className="flex gap-6">
                  <div className="text-center">
                    <div className="font-display text-2xl font-semibold text-primary">
                      {card.gpa}
                    </div>
                    <div className="text-xs text-muted-foreground">GPA / 4.0</div>
                  </div>
                  <div className="text-center">
                    <div className="font-display text-2xl font-semibold text-teal-foreground">
                      {card.averagePct}%
                    </div>
                    <div className="text-xs text-muted-foreground">Average</div>
                  </div>
                </div>
              </Card>

              <Card className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-left">
                        <th className="px-4 py-3 font-medium text-muted-foreground">Subject</th>
                        <th className="px-4 py-3 font-medium text-muted-foreground">Marks</th>
                        <th className="px-4 py-3 font-medium text-muted-foreground">Percentage</th>
                        <th className="px-4 py-3 text-right font-medium text-muted-foreground">
                          Grade
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {card.rows.map((r) => (
                        <tr key={r.id} className="border-b border-border/70 last:border-0">
                          <td className="px-4 py-3 font-medium">{r.subject}</td>
                          <td className="px-4 py-3">
                            {r.marks} / {r.maxMarks}
                          </td>
                          <td className="px-4 py-3">{r.percentage}%</td>
                          <td className="px-4 py-3 text-right">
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
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          ),
        }))}
      />
    </div>
  );
}
