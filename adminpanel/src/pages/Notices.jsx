/** Notices — notices module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function Notices() {
  return (
    <div>
      <PageHeader
        title="Notices"
        subtitle="School-wide and class announcements."
      />
      <PendingModule title="Notices" />
    </div>
  );
}
