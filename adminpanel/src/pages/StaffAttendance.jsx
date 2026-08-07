/** StaffAttendance — staff module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function StaffAttendance() {
  return (
    <div>
      <PageHeader
        title="Staff Attendance"
        subtitle="Attendance records for support staff."
      />
      <PendingModule title="Staff Attendance" />
    </div>
  );
}
