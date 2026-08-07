/** MeritList — exams module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function MeritList() {
  return (
    <div>
      <PageHeader
        title="Merit List"
        subtitle="Ranked students by exam average."
      />
      <PendingModule title="Merit List" />
    </div>
  );
}
