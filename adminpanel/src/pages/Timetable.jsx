/** Timetable — build/edit the weekly class timetable with a period grid. */
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Loader } from "@/components/common/Loader";
import { TimetableSlotDialog } from "@/components/timetable/TimetableSlotDialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { WEEK_DAYS } from "@/utils/constants";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { timetableApi } from "@/services/timetableApi";
import { teacherApi } from "@/services/teacherApi";
const PERIODS = [1, 2, 3, 4, 5, 6, 7];
export function Timetable() {
  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const { data: teachers } = useFetch(() => teacherApi.getTeachers(), []);
  const [classId, setClassId] = useState("c1");
  const {
    data: slots,
    loading,
    refetch,
  } = useFetch(() => timetableApi.getTimetable(classId), [classId]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [slot, setSlot] = useState(null);
  const grid = {};
  (slots ?? []).forEach((s) => {
    grid[`${s.day}-${s.period}`] = s;
  });
  const openNew = () => {
    setSlot(null);
    setDialogOpen(true);
  };
  const handleSubmit = async (values) => {
    const res = await timetableApi.saveSlot({
      classId,
      day: values.day,
      period: values.period,
      subject: values.subject,
      teacherId: values.teacherId,
    });
    toast.success(res.message);
    setDialogOpen(false);
    void refetch();
  };
  return (
    <div>
      <PageHeader
        title="Timetable"
        subtitle="Weekly schedule per class — subject and teacher per period."
        actions={
          <>
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Select class" />
              </SelectTrigger>
              <SelectContent>
                {(classes ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={openNew}>
              <Plus className="size-4" /> Add slot
            </Button>
          </>
        }
      />

      {loading ? (
        <Loader label="Building timetable…" />
      ) : (
        <div className="surface-card overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left">
                <th className="px-4 py-3 font-medium text-muted-foreground">Period</th>
                {WEEK_DAYS.map((day) => (
                  <th key={day} className="px-4 py-3 font-medium text-muted-foreground">
                    {day}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((period) => (
                <tr key={period} className="border-b border-border/70 last:border-0">
                  <td className="px-4 py-2 font-medium text-muted-foreground">P{period}</td>
                  {WEEK_DAYS.map((day) => {
                    const cell = grid[`${day}-${period}`];
                    return (
                      <td key={day} className="px-2 py-2 align-top">
                        {cell ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSlot(cell);
                              setDialogOpen(true);
                            }}
                            className="group flex w-full flex-col gap-0.5 rounded-lg border border-border bg-primary-soft/50 p-2 text-left transition-colors hover:border-primary/50 hover:bg-primary-soft"
                          >
                            <span className="text-xs font-semibold">{cell.subject}</span>
                            <span className="truncate text-[11px] text-muted-foreground">
                              {cell.teacherName}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1 text-[10px] text-primary opacity-0 transition-opacity group-hover:opacity-100">
                              <Pencil className="size-3" /> Edit
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={openNew}
                            className="flex w-full items-center justify-center rounded-lg border border-dashed border-border p-2 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                          >
                            + Free
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <TimetableSlotDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        slot={slot}
        teachers={teachers ?? []}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
