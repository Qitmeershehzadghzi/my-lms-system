import { CalendarDays, Clock3, MapPin, GraduationCap, School } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { timetableApi } from "@/services/timetableApi";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function StudentTimetable() {
  const { data, loading } = useFetch(() => timetableApi.getMyTimetable(), []);

  const items = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  const grouped = DAYS.map((day) => ({
    day,
    entries: items
      .filter((i) => (i.day || "").toLowerCase() === day.toLowerCase())
      .sort((a, b) => String(a.timeSlot || "").localeCompare(String(b.timeSlot || ""))),
  })).filter((g) => g.entries.length > 0);

  return (
    <div className="space-y-6">
      <PageHeader title="My Timetable" subtitle="Your weekly class schedule, day by day." />

      {loading ? (
        <div className="space-y-6">
          {[0, 1].map((i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="h-6 w-40" />
              {[0, 1, 2].map((j) => (
                <Skeleton key={j} className="h-20 w-full rounded-2xl" />
              ))}
            </div>
          ))}
        </div>
      ) : grouped.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No timetable yet"
            description="Your class timetable hasn't been published yet. Once your school assigns periods, they'll appear here grouped by day."
            icon={<CalendarDays className="size-6" />}
          />
        </Card>
      ) : (
        <div className="space-y-8">
          {grouped.map(({ day, entries }) => (
            <section key={day} className="animate-fade-up">
              <div className="mb-3 flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <CalendarDays className="size-4" />
                </span>
                <h2 className="font-display text-lg font-semibold">{day}</h2>
                <Badge variant="muted" className="ml-auto">
                  {entries.length} {entries.length === 1 ? "period" : "periods"}
                </Badge>
              </div>

              <div className="space-y-3">
                {entries.map((item) => (
                  <Card
                    key={item.id || item._id}
                    className="group flex items-center gap-4 p-4 transition-all duration-200 hover:border-primary/25 hover:shadow-lift"
                  >
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-primary-soft to-violet-soft text-primary">
                      <Clock3 className="size-4" />
                      <span className="mt-0.5 text-[10px] font-semibold leading-none">
                        {String(item.timeSlot || "").split(" ")[0] || "—"}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{item.subject}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <GraduationCap className="size-3.5" /> Teacher:{" "}
                          {item.teacherId?.name || "N/A"}
                        </span>
                        {item.room && (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="size-3.5" /> Room {item.room}
                          </span>
                        )}
                        <span className="flex items-center gap-1.5">
                          <School className="size-3.5" /> {item.timeSlot}
                        </span>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
