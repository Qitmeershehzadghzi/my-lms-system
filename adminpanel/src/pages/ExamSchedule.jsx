/** ExamSchedule — exams module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function ExamSchedule() {
  return (
    <div>
      <PageHeader
        title="Exam Schedule"
        subtitle="Exams, dates and mark entry windows."
      />
      <PendingModule title="Exams" />
    </div>
  );
}
