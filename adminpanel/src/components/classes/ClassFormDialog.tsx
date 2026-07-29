/** ClassFormDialog — create or edit a class and assign teachers. */
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import type { ClassWithStats } from "@/services/classApi";
import type { TeacherWithClasses } from "@/services/teacherApi";

export interface ClassFormValues {
  name: string;
  level: string;
  room: string;
  teacherIds: string[];
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: ClassWithStats | null;
  teachers: TeacherWithClasses[];
  onSubmit: (values: ClassFormValues) => void;
}

const EMPTY: ClassFormValues = { name: "", level: "", room: "", teacherIds: [] };

export function ClassFormDialog({ open, onOpenChange, editing, teachers, onSubmit }: Props) {
  const [values, setValues] = useState<ClassFormValues>(EMPTY);

  useEffect(() => {
    setValues(
      editing
        ? { name: editing.name, level: editing.level, room: editing.room, teacherIds: [...editing.teacherIds] }
        : EMPTY,
    );
  }, [editing, open]);

  const toggleTeacher = (id: string) =>
    setValues((v) => ({
      ...v,
      teacherIds: v.teacherIds.includes(id)
        ? v.teacherIds.filter((t) => t !== id)
        : [...v.teacherIds, id],
    }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Edit class" : "Add new class"}</DialogTitle>
          <DialogDescription>Set the class details and assign teaching staff.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="class-name">Class name</Label>
            <Input
              id="class-name"
              value={values.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
              placeholder="Darjah Awwal"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="class-level">Level</Label>
              <Input
                id="class-level"
                value={values.level}
                onChange={(e) => setValues({ ...values, level: e.target.value })}
                placeholder="Year 1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="class-room">Room / hall</Label>
              <Input
                id="class-room"
                value={values.room}
                onChange={(e) => setValues({ ...values, room: e.target.value })}
                placeholder="Hall A"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Assigned teachers</Label>
            <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border border-border p-3">
              {teachers.map((t) => (
                <label key={t.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={values.teacherIds.includes(t.id)}
                    onCheckedChange={() => toggleTeacher(t.id)}
                  />
                  <span>{t.name}</span>
                  <span className="text-xs text-muted-foreground">· {t.subject}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!values.name.trim()} onClick={() => onSubmit(values)}>
            {editing ? "Save changes" : "Create class"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
