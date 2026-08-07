/** FeeStructure — fees module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function FeeStructure() {
  return (
    <div>
      <PageHeader
        title="Fee Structure"
        subtitle="Term-wise fee amounts per class."
      />
      <PendingModule title="Fee Structure" />
    </div>
  );
}
