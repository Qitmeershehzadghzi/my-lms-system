import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher my attendance — backend attendance module not implemented yet. */
export default function MyAttendance() {
  return (
    <div className="space-y-6">
      <PageHeader title="My Attendance" subtitle="Your personal attendance history." />
      <PendingModule title="Attendance" />
    </div>
  );
}
