import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher mark attendance — backend attendance module not implemented yet. */
export default function MarkAttendance() {
  return (
    <div className="space-y-6">
      <PageHeader title="Mark Attendance" subtitle="Record daily attendance for your classes." />
      <PendingModule title="Attendance" />
    </div>
  );
}
