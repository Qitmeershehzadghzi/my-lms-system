/** ResultsOverview — exams module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function ResultsOverview() {
  return (
    <div>
      <PageHeader
        title="Exam Results"
        subtitle="Published results across exams and classes."
      />
      <PendingModule title="Exam Results" />
    </div>
  );
}
