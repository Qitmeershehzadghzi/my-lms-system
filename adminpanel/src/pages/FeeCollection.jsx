/** FeeCollection — fees module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function FeeCollection() {
  return (
    <div>
      <PageHeader
        title="Fee Collection"
        subtitle="Payments received across terms."
      />
      <PendingModule title="Fee Collection" />
    </div>
  );
}
