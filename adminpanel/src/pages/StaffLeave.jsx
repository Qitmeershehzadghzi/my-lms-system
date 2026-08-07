/** StaffLeave — staff module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function StaffLeave() {
  return (
    <div>
      <PageHeader
        title="Leave Requests"
        subtitle="Staff leave requests and approvals."
      />
      <PendingModule title="Staff Leave" />
    </div>
  );
}
