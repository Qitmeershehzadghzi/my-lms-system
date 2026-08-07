import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Student class content — backend content module not implemented yet. */
export default function ClassContent() {
  return (
    <div className="space-y-6">
      <PageHeader title="Class Content" subtitle="Notes, books and past papers for your class." />
      <PendingModule title="Class Content" />
    </div>
  );
}
