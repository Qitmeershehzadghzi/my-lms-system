import { useState } from "react";
import { Users, ChevronRight } from "lucide-react";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { students } from "@/utils/mockData";
import { initials } from "@/utils/formatters";

/** List classes assigned to the teacher, with a student roster drawer per class. */
export default function MyClasses() {
  const { user } = useAuth();
  const { data: classes, loading } = useFetch(() => classesForTeacher(user!.id), [user?.id]);
  const [openId, setOpenId] = useState<string | null>(null);

  if (loading) return <Loader />;

  const openClass = classes?.find((c) => c.id === openId) ?? null;
  const roster = openClass ? students.filter((s) => openClass.studentIds.includes(s.id)) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">My Classes</h1>
        <p className="text-sm text-muted-foreground">Classes assigned to you this term.</p>
      </div>

      {(classes ?? []).length === 0 ? (
        <EmptyState title="No classes assigned" icon={<Users className="h-6 w-6" />} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {classes!.map((c) => (
            <Card key={c.id} className="flex cursor-pointer flex-col" as="button" >
              <button onClick={() => setOpenId(c.id)} className="flex flex-1 flex-col items-start text-left">
                <div className="text-xs uppercase tracking-wider text-muted-foreground">{c.level}</div>
                <div className="mt-1 font-display text-lg font-semibold">{c.name}</div>
                <div className="mt-1 text-xs text-muted-foreground">{c.schedule}</div>
                <div className="mt-4 flex w-full items-center justify-between">
                  <Badge variant="default"><Users className="h-3 w-3" /> {c.studentIds.length}</Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>
            </Card>
          ))}
        </div>
      )}

      {openClass && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={() => setOpenId(null)}>
          <div className="w-full max-w-lg rounded-t-2xl bg-card sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="border-b border-border p-5">
              <div className="text-xs uppercase text-muted-foreground">{openClass.level}</div>
              <div className="font-display text-xl font-semibold">{openClass.name}</div>
              <div className="text-sm text-muted-foreground">{roster.length} students</div>
            </div>
            <div className="max-h-[60vh] overflow-y-auto p-3">
              {roster.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full gradient-primary text-sm font-semibold text-primary-foreground">
                    {initials(s.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{s.name}</div>
                    <div className="truncate text-xs text-muted-foreground">{s.rollNo} · {s.phone}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t border-border p-3 text-right">
              <button onClick={() => setOpenId(null)} className="rounded-lg px-4 py-2 text-sm hover:bg-muted">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
