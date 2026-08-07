import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Parent–teacher messaging — backend messages module not implemented yet. */
export default function MessagesTeacher() {
  return (
    <div className="space-y-6">
      <PageHeader title="Messages" subtitle="Message your child's teachers." />
      <PendingModule title="Messaging" />
    </div>
  );
}
