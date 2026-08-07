import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher notices — backend notices module not implemented yet. */
export default function Notices() {
  return (
    <div className="space-y-6">
      <PageHeader title="Notices" subtitle="School announcements for staff." />
      <PendingModule title="Notices" />
    </div>
  );
}
