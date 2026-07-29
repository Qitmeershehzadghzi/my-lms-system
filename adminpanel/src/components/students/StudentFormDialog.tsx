/** StudentFormDialog — add or edit a student record with live QR preview. */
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QRCodeImage } from "@/components/common/QRCodeImage";
import type { ClassWithStats } from "@/services/classApi";
import type { StudentWithClass } from "@/services/studentApi";

export interface StudentFormValues {
  name: string;
  rollNo: string;
  guardian: string;
  classId: string;
  phone: string;
  email: string;
  status: "active" | "inactive";
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: StudentWithClass | null;
  classes: ClassWithStats[];
  onSubmit: (values: StudentFormValues) => void;
}

const EMPTY: StudentFormValues = {
  name: "",
  rollNo: "",
  guardian: "",
  classId: "",
  phone: "",
  email: "",
  status: "active",
};

export function StudentFormDialog({ open, onOpenChange, editing, classes, onSubmit }: Props) {
  const [values, setValues] = useState<StudentFormValues>(EMPTY);

  useEffect(() => {
    setValues(
      editing
        ? {
            name: editing.name,
            rollNo: editing.rollNo,
            guardian: editing.guardian,
            classId: editing.classId,
            phone: editing.phone,
            email: editing.email,
            status: editing.status,
          }
        : { ...EMPTY, rollNo: `JTM-${Math.floor(100 + Math.random() * 899)}`, classId: classes[0]?.id ?? "" },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, open]);

  const set = (patch: Partial<StudentFormValues>) => setValues((v) => ({ ...v, ...patch }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit student" : "Add student"}</DialogTitle>
          <DialogDescription>Personal details, class placement and contact info.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 sm:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="s-name">Full name</Label>
                <Input id="s-name" value={values.name} onChange={(e) => set({ name: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-roll">Roll number</Label>
                <Input id="s-roll" value={values.rollNo} onChange={(e) => set({ rollNo: e.target.value })} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="s-guardian">Guardian name</Label>
                <Input
                  id="s-guardian"
                  value={values.guardian}
                  onChange={(e) => set({ guardian: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Class</Label>
                <Select value={values.classId} onValueChange={(v) => set({ classId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="s-phone">Contact number</Label>
                <Input id="s-phone" value={values.phone} onChange={(e) => set({ phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="s-email">Email</Label>
                <Input id="s-email" value={values.email} onChange={(e) => set({ email: e.target.value })} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={values.status} onValueChange={(v) => set({ status: v as "active" | "inactive" })}>
                <SelectTrigger className="sm:w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <div className="flex size-28 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
              Photo
            </div>
            <QRCodeImage value={editing?.id ?? (values.rollNo || "new-student")} size={112} />
            <p className="max-w-28 text-center text-[10px] text-muted-foreground">
              QR is generated automatically
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!values.name.trim() || !values.classId} onClick={() => onSubmit(values)}>
            {editing ? "Save changes" : "Add student"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
