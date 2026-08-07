/** DueReports — fees module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function DueReports() {
  return (
    <div>
      <PageHeader
        title="Due Reports"
        subtitle="Students with outstanding fee balances."
      />
      <PendingModule title="Fee Dues" />
    </div>
  );
}
