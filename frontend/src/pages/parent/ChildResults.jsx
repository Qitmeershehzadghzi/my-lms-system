import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Parent child results — backend exams module not implemented yet. */
export default function ChildResults() {
  return (
    <div className="space-y-6">
      <PageHeader title="Child Results" subtitle="Your child's exam results and report cards." />
      <PendingModule title="Exam Results" />
    </div>
  );
}
