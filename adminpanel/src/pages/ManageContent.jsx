/** ManageContent — content library module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function ManageContent() {
  return (
    <div>
      <PageHeader
        title="Content Library"
        subtitle="Notes, books and past papers for classes."
      />
      <PendingModule title="Content Library" />
    </div>
  );
}
