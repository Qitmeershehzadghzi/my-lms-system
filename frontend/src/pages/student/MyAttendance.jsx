import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Student attendance history — backend attendance module not implemented yet. */
export default function MyAttendance() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="My Attendance"
        subtitle="Attendance records and monthly summary."
      />
      <PendingModule title="Attendance" />
    </div>
  );
}
