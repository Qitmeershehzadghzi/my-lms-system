import { useState } from "react";
import { Users, ChevronRight } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { studentsInClass } from "@/services/studentApi";
import { initials } from "@/utils/formatters";

/** Teacher classes — class cards with a student roster modal per class. */
export default function MyClasses() {
  const { user } = useAuth();
  const { data: classes, loading } = useFetch(() => classesForTeacher(user.id), [user?.id]);
  const [openId, setOpenId] = useState(null);
  const { data: roster = [] } = useFetch(() => openId ? studentsInClass(openId) : Promise.resolve({ success: true, data: [] }), [openId]);

  if (loading) return <Loader />;

  const openClass = (classes ?? []).find((c) => c.id === openId) ?? null;


  return (
    <div className="space-y-6">
      <PageHeader title="My Classes" subtitle="Classes assigned to you this term." />

      {(classes ?? []).length === 0 ? (
        <EmptyState title="No classes assigned" icon={<Users className="h-6 w-6" />} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(classes ?? []).map((c) => (
            <Card key={c.id} className="flex flex-col">
              <button
                onClick={() => setOpenId(c.id)}
                className="flex flex-1 flex-col items-start text-left"
              >
                <div className="text-xs uppercase tracking-wider text-muted-foreground">
                  {c.section} · {c.room}
                </div>
                <div className="mt-1 font-display text-lg font-semibold">{c.name}</div>
                <div className="mt-4 flex w-full items-center justify-between">
                  <Badge variant="default">
                    <Users className="h-3 w-3" /> {c.studentCount ?? c.studentIds?.length ?? 0} students
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>
            </Card>
          ))}
        </div>
      )}

      {/* Roster modal */}
      <Modal
        open={!!openClass}
        onClose={() => setOpenId(null)}
        title={openClass?.name ?? ""}
        description={openClass ? `${roster.length} students` : ""}
        className="max-h-[85vh] overflow-y-auto"
      >
        <div className="space-y-1">
          {roster.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted">
              <div className="flex h-9 w-9 items-center justify-center rounded-full gradient-primary text-sm font-semibold text-primary-foreground">
                {initials(s.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{s.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {s.rollNo} · {s.phone}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
