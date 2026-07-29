/** ClassRosterSheet — full student roster for a selected class. */
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { StatusBadge } from "@/components/common/StatusBadge";
import { EmptyState } from "@/components/common/EmptyState";
import { Users } from "lucide-react";
import type { ClassWithStats } from "@/services/classApi";
import type { StudentWithClass } from "@/services/studentApi";

interface Props {
  klass: ClassWithStats | null;
  students: StudentWithClass[];
  onOpenChange: (open: boolean) => void;
}

export function ClassRosterSheet({ klass, students, onOpenChange }: Props) {
  const roster = students.filter((s) => s.classId === klass?.id);

  return (
    <Sheet open={!!klass} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">{klass?.name}</SheetTitle>
          <SheetDescription>
            {klass?.level} · {klass?.room} · {roster.length} students
          </SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-6">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Teachers
          </p>
          <p className="mb-5 text-sm">
            {klass?.teacherNames.length ? klass.teacherNames.join(", ") : "No teacher assigned"}
          </p>

          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Student roster
          </p>
          {roster.length === 0 ? (
            <EmptyState icon={Users} title="No students yet" description="Add students to this class." />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {roster.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    <p className="text-xs text-muted-foreground">{s.rollNo}</p>
                  </div>
                  <StatusBadge status={s.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
