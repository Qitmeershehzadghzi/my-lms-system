import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher upload content — backend content module not implemented yet. */
export default function UploadContent() {
  return (
    <div className="space-y-6">
      <PageHeader title="Upload Content" subtitle="Share notes, books and past papers with your classes." />
      <PendingModule title="Content Library" />
    </div>
  );
}
