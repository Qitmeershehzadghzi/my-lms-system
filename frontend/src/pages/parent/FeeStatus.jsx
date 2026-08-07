import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Parent fee status — backend fees module not implemented yet. */
export default function FeeStatus() {
  return (
    <div className="space-y-6">
      <PageHeader title="Fee Status" subtitle="Your child's fee payments and dues." />
      <PendingModule title="Fees" />
    </div>
  );
}
