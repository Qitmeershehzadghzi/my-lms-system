import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher enter marks — backend exams module not implemented yet. */
export default function EnterMarks() {
  return (
    <div className="space-y-6">
      <PageHeader title="Enter Marks" subtitle="Record exam marks for your classes." />
      <PendingModule title="Exams & Marks" />
    </div>
  );
}
