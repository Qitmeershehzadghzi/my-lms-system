import { School, Users, DoorOpen, Hash } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, SkeletonCard } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";

export default function TeacherMyClasses() {
  const { data, loading } = useFetch(() => classApi.getClasses(), []);

  if (loading)
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} lines={2} />
        ))}
      </div>
    );

  const classes = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6">
      <PageHeader title="My Classes" subtitle="The sections you teach this term." />

      {classes.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            title="No classes assigned yet"
            description="Once the school assigns you classes, your sections and rosters will appear here."
            icon={<School className="size-6" />}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {classes.map((cls) => (
            <Card
              key={cls.id || cls._id}
              className="group p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-lift"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet text-white shadow-md shadow-primary/25 transition-transform duration-300 group-hover:scale-105">
                    <School className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold">{cls.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Grade {cls.grade} · Section {cls.section}
                    </p>
                  </div>
                </div>
                <Badge variant="primary">
                  {cls.grade}-{cls.section}
                </Badge>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  <Users className="size-3.5 text-primary" /> Capacity {cls.capacity ?? "—"}
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  <DoorOpen className="size-3.5 text-teal" /> {cls.room || "Room N/A"}
                </div>
                <div className="col-span-2 flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                  <Hash className="size-3.5 text-amber" /> Class ID: {cls.id || cls._id}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
