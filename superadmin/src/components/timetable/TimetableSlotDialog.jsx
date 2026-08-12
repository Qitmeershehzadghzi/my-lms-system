/** TimetableSlotDialog — assign subject + teacher to a class/day/period slot. */
import { useEffect, useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUBJECTS, WEEK_DAYS } from "@/utils/constants";
export function TimetableSlotDialog({ open, onOpenChange, slot, teachers, onSubmit }) {
  const [values, setValues] = useState({
    day: WEEK_DAYS[0],
    period: 1,
    subject: SUBJECTS[0],
    teacherId: "",
  });
  useEffect(() => {
    setValues({
      day: slot?.day ?? WEEK_DAYS[0],
      period: slot?.period ?? 1,
      subject: slot?.subject ?? SUBJECTS[0],
      teacherId: slot?.teacherId ?? teachers[0]?.id ?? "",
    });
  }, [slot, open, teachers]);
  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={slot ? "Edit timetable slot" : "Add timetable slot"}
      description="Pick the subject and teacher for this period."
      footer={
        <Button disabled={!values.teacherId} onClick={() => onSubmit(values)}>
          Save slot
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Day</Label>
          <Select value={values.day} onValueChange={(v) => set({ day: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WEEK_DAYS.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Period</Label>
          <Select value={String(values.period)} onValueChange={(v) => set({ period: Number(v) })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                <SelectItem key={p} value={String(p)}>
                  Period {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Subject</Label>
          <Select value={values.subject} onValueChange={(v) => set({ subject: v })}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SUBJECTS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Teacher</Label>
          <Select value={values.teacherId} onValueChange={(v) => set({ teacherId: v })}>
            <SelectTrigger>
              <SelectValue placeholder="Select teacher" />
            </SelectTrigger>
            <SelectContent>
              {teachers.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name} · {t.subject}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </Modal>
  );
}
