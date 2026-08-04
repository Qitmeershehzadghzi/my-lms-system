import { useMemo, useState } from "react";
import { Save, Search } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { markBatch } from "@/services/attendanceApi";
import { studentsInClass } from "@/services/studentApi";
import { initials } from "@/utils/formatters";
import { cn } from "@/lib/utils";

/** Manual attendance marking fallback (used when QR scan isn't available). */
export default function MarkAttendance() {
  const { user } = useAuth();
  const { data: classes, loading } = useFetch(() => classesForTeacher(user.id), [user?.id]);
  const [classId, setClassId] = useState("");
  const { data: classStudents = [] } = useFetch(() => classId ? studentsInClass(classId) : Promise.resolve({ success: true, data: [] }), [classId]);
  const [query, setQuery] = useState("");
  const [marks, setMarks] = useState({});
  const [saving, setSaving] = useState(false);
  const date = new Date().toISOString().slice(0, 10);

  const roster = useMemo(() => {
    const klass = (classes ?? []).find((c) => c.id === classId);
    if (!klass) return [];
    return classStudents
      .filter(
        (s) =>
          s.name.toLowerCase().includes(query.toLowerCase()) ||
          s.rollNo.toLowerCase().includes(query.toLowerCase()),
      );
  }, [classStudents, classId, query]);

  const setStatus = (id, status) => setMarks((m) => ({ ...m, [id]: status }));

  const setAll = (status) => {
    const next = { ...marks };
    roster.forEach((r) => (next[r.id] = status));
    setMarks(next);
  };

  const save = async () => {
    if (!classId) return toast.error("Select a class");
    const entries = Object.entries(marks).map(([userId, status]) => ({
      userId,
      classId,
      date,
      status,
    }));
    if (entries.length === 0) return toast.error("Mark at least one student");
    setSaving(true);
    const res = await markBatch(entries);
    setSaving(false);
    if (res.success) toast.success(res.message ?? "Saved");
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mark Attendance"
        subtitle="Manual fallback when QR scanning isn't available."
      />

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setMarks({});
            }}
            className="rounded-lg border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="">Select class</option>
            {(classes ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or roll no"
              className="w-full rounded-lg border border-input bg-card py-2 pl-9 pr-3 text-sm"
            />
          </div>

          <div className="flex gap-1 text-xs">
            <button
              onClick={() => setAll("present")}
              className="rounded-lg bg-success/15 px-3 py-2 font-medium text-success"
            >
              All present
            </button>
            <button
              onClick={() => setAll("absent")}
              className="rounded-lg bg-destructive/15 px-3 py-2 font-medium text-destructive"
            >
              All absent
            </button>
          </div>
        </div>
      </Card>

      {classId && (
        <Card className="p-0">
          {roster.length === 0 ? (
            <EmptyState title="No students match" />
          ) : (
            <div className="divide-y divide-border">
              {roster.map((s) => (
                <div key={s.id} className="flex items-center gap-3 p-3 sm:p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-primary text-sm font-semibold text-primary-foreground">
                    {initials(s.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{s.name}</div>
                    <div className="truncate text-xs text-muted-foreground">{s.rollNo}</div>
                  </div>
                  <div className="flex gap-1">
                    {["present", "late", "absent"].map((st) => {
                      const active = marks[s.id] === st;
                      const styles =
                        st === "present"
                          ? active
                            ? "bg-success text-white"
                            : "text-success bg-success/10"
                          : st === "late"
                            ? active
                              ? "bg-warning text-white"
                              : "text-[color:var(--warning)] bg-warning/10"
                            : active
                              ? "bg-destructive text-white"
                              : "text-destructive bg-destructive/10";
                      return (
                        <button
                          key={st}
                          onClick={() => setStatus(s.id, st)}
                          className={cn(
                            "rounded-lg px-2.5 py-1 text-xs font-medium capitalize",
                            styles,
                          )}
                        >
                          {st[0].toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-border p-4 text-right">
            <button
              onClick={save}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save attendance"}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
}
