import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Parent notices — backend notices module not implemented yet. */
export default function Notices() {
  return (
    <div className="space-y-6">
      <PageHeader title="Notices" subtitle="Announcements relevant to your child." />
      <PendingModule title="Notices" />
    </div>
  );
}
