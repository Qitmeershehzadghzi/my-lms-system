/** Timetable — timetable module pending backend implementation. */
import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

export function Timetable() {
  return (
    <div>
      <PageHeader
        title="Timetable"
        subtitle="Weekly class schedules."
      />
      <PendingModule title="Timetable" />
    </div>
  );
}
