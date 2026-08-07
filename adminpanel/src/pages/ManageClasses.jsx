/** ManageClasses — classes module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function ManageClasses() {
  return (
    <div>
      <PageHeader
        title="Manage Classes"
        subtitle="Sections, grades and class rosters."
      />
      <PendingModule title="Classes" />
    </div>
  );
}
