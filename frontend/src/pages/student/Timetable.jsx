import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Student timetable — backend timetable module not implemented yet. */
export default function Timetable() {
  return (
    <div className="space-y-6">
      <PageHeader title="Timetable" subtitle="Your weekly class schedule." />
      <PendingModule title="Timetable" />
    </div>
  );
}
