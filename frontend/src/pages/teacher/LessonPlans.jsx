import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher lesson plans — backend lesson-plans module not implemented yet. */
export default function LessonPlans() {
  return (
    <div className="space-y-6">
      <PageHeader title="Lesson Plans" subtitle="Plan and track weekly lessons." />
      <PendingModule title="Lesson Plans" />
    </div>
  );
}
