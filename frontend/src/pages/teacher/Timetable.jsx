import { useState } from "react";
import { Card } from "@/components/common/Card";
import { Loader } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabs } from "@/components/common/Tabs";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { forTeacher } from "@/services/timetableApi";
import { classes } from "@/utils/mockData";

/** Teacher weekly timetable — day tabs with the periods they teach. */
export default function Timetable() {
  const { user } = useAuth();
  const { data: rows, loading } = useFetch(() => forTeacher(user.id), [user?.id]);
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const [day, setDay] = useState(days[Math.min(Math.max(new Date().getDay() - 1, 0), 4)]);

  if (loading) return <Loader />;

  const dayRows = (rows ?? []).filter((r) => r.day === day);
  const className = (id) => classes.find((c) => c.id === id)?.name ?? id.toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader title="My Timetable" subtitle="Your weekly teaching schedule." />

      <Tabs
        value={day}
        onValueChange={setDay}
        items={days.map((d) => ({
          value: d,
          label: d.slice(0, 3),
          content: (
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border px-5 py-3">
                <h2 className="font-display text-lg font-semibold">{day}</h2>
                <p className="text-xs text-muted-foreground">{dayRows.length} periods</p>
              </div>
              <div className="divide-y divide-border">
                {dayRows.map((slot) => (
                  <div key={slot.id} className="flex items-center gap-4 px-5 py-3.5">
                    <div className="w-28 shrink-0">
                      <div className="text-sm font-semibold text-primary">{slot.start}</div>
                      <div className="text-xs text-muted-foreground">{slot.end}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{slot.subject}</div>
                      <div className="truncate text-xs text-muted-foreground">{slot.room}</div>
                    </div>
                    <Badge variant="teal">{className(slot.classId)}</Badge>
                  </div>
                ))}
                {dayRows.length === 0 && (
                  <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                    No periods on this day.
                  </p>
                )}
              </div>
            </Card>
          ),
        }))}
      />
    </div>
  );
}
