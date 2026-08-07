import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Student homework — backend homework module not implemented yet. */
export default function Homework() {
  return (
    <div className="space-y-6">
      <PageHeader title="Homework" subtitle="Assignments, due dates and submissions." />
      <PendingModule title="Homework" />
    </div>
  );
}
