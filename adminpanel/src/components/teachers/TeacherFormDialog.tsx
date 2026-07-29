/** TeacherFormDialog — add or edit a teacher and their class assignments. */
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SUBJECTS } from "@/utils/constants";
import type { ClassWithStats } from "@/services/classApi";
import type { TeacherWithClasses } from "@/services/teacherApi";

export interface TeacherFormValues {
  name: string;
  employeeNo: string;
  subject: string;
  classIds: string[];
  phone: string;
  email: string;
  status: "active" | "inactive";
}

const EMPTY: TeacherFormValues = {
  name: "",
  employeeNo: "",
  subject: SUBJECTS[0],
  classIds: [],
  phone: "",
  email: "",
  status: "active",
};

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: TeacherWithClasses | null;
  classes: ClassWithStats[];
  onSubmit: (values: TeacherFormValues) => void;
}

export function TeacherFormDialog({ open, onOpenChange, editing, classes, onSubmit }: Props) {
  const [values, setValues] = useState<TeacherFormValues>(EMPTY);

  useEffect(() => {
    setValues(
      editing
        ? {
            name: editing.name,
            employeeNo: editing.employeeNo,
            subject: editing.subject,
            classIds: [...editing.classIds],
            phone: editing.phone,
            email: editing.email,
            status: editing.status,
          }
        : { ...EMPTY, employeeNo: `EMP-${Math.floor(1000 + Math.random() * 8999)}` },
    );
  }, [editing, open]);

  const set = (patch: Partial<TeacherFormValues>) => setValues((v) => ({ ...v, ...patch }));
  const toggleClass = (id: string) =>
    setValues((v) => ({
      ...v,
      classIds: v.classIds.includes(id) ? v.classIds.filter((c) => c !== id) : [...v.classIds, id],
    }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit teacher" : "Add teacher"}</DialogTitle>
          <DialogDescription>Staff details, subject and assigned classes.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="t-name">Full name</Label>
              <Input id="t-name" value={values.name} onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-emp">Employee number</Label>
              <Input
                id="t-emp"
                value={values.employeeNo}
                onChange={(e) => set({ employeeNo: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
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
              <Label>Status</Label>
              <Select value={values.status} onValueChange={(v) => set({ status: v as "active" | "inactive" })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="t-phone">Contact number</Label>
              <Input id="t-phone" value={values.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-email">Email</Label>
              <Input id="t-email" value={values.email} onChange={(e) => set({ email: e.target.value })} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Assigned classes</Label>
            <div className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2">
              {classes.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm">
                  <Checkbox checked={values.classIds.includes(c.id)} onCheckedChange={() => toggleClass(c.id)} />
                  {c.name}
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
            {editing ? "Save changes" : "Add teacher"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
