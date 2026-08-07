import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Student notices — backend notices module not implemented yet. */
export default function Notices() {
  return (
    <div className="space-y-6">
      <PageHeader title="Notices" subtitle="Announcements for your class and the whole school." />
      <PendingModule title="Notices" />
    </div>
  );
}
