import { PageHeader } from "@/components/common/PageHeader";
import { PendingModule } from "@/components/common/PendingModule";

/** Teacher timetable — backend timetable module not implemented yet. */
export default function Timetable() {
  return (
    <div className="space-y-6">
      <PageHeader title="My Timetable" subtitle="Your weekly teaching schedule." />
      <PendingModule title="Timetable" />
    </div>
  );
}
