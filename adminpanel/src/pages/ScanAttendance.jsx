/** ScanAttendance — attendance module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function ScanAttendance() {
  return (
    <div>
      <PageHeader
        title="Scan Attendance"
        subtitle="QR-gate attendance scanning."
      />
      <PendingModule title="Attendance Scanning" />
    </div>
  );
}
