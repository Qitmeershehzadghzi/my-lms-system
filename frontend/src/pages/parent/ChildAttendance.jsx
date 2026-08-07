import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Parent child attendance — backend attendance module not implemented yet. */
export default function ChildAttendance() {
  return (
    <div className="space-y-6">
      <PageHeader title="Child Attendance" subtitle="Your child's attendance history." />
      <PendingModule title="Attendance" />
    </div>
  );
}
