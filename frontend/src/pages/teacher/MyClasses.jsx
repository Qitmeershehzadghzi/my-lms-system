import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher classes — backend classes module not implemented yet. */
export default function MyClasses() {
  return (
    <div className="space-y-6">
      <PageHeader title="My Classes" subtitle="The classes you teach and their rosters." />
      <PendingModule title="Classes" />
    </div>
  );
}
