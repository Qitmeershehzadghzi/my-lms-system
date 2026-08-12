import { CalendarDays } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { timetableApi } from "@/services/timetableApi";

export default function StudentTimetable() {
  const { data, loading } = useFetch(() => timetableApi.getMyTimetable(), []);

  if (loading) return <Loader />;

  const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-primary" />
          <h1 className="font-display text-xl font-semibold">My Class Timetable</h1>
        </div>
      </Card>

      {items.length === 0 ? (
        <Card className="text-center py-8 text-muted-foreground">No timetable entries assigned yet.</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id || item._id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <Badge variant="primary">{item.day}</Badge>
                <span className="text-xs text-muted-foreground">{item.timeSlot}</span>
              </div>
              <p className="font-semibold text-lg">{item.subject}</p>
              <p className="text-sm text-muted-foreground">Teacher: {item.teacherId?.name || "N/A"}</p>
              {item.room && <p className="text-xs text-muted-foreground">Room: {item.room}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
