import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher post homework — backend homework module not implemented yet. */
export default function PostHomework() {
  return (
    <div className="space-y-6">
      <PageHeader title="Post Homework" subtitle="Create assignments for your classes." />
      <PendingModule title="Homework" />
    </div>
  );
}
