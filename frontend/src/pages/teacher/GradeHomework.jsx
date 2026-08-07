import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher grade homework — backend homework module not implemented yet. */
export default function GradeHomework() {
  return (
    <div className="space-y-6">
      <PageHeader title="Grade Homework" subtitle="Review and grade student submissions." />
      <PendingModule title="Homework Grading" />
    </div>
  );
}
