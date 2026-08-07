import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Student exam results — backend exams module not implemented yet. */
export default function ExamResults() {
  return (
    <div className="space-y-6">
      <PageHeader title="Exam Results" subtitle="Your published results and report cards." />
      <PendingModule title="Exam Results" />
    </div>
  );
}
