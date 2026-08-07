/** AttendanceReports — attendance module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function AttendanceReports() {
  return (
    <div>
      <PageHeader
        title="Attendance Reports"
        subtitle="Per-class and per-student attendance analytics."
      />
      <PendingModule title="Attendance" />
    </div>
  );
}
