/**
 * TeacherFormDialog — add or edit a teacher record with password setting & eye toggle.
 */
import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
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
import { SUBJECTS } from "@/utils/constants";
import { classApi } from "@/services/classApi";

const EMPTY = {
  name: "",
  employeeNo: "",
  subject: SUBJECTS[0] || "General",
  classIds: [],
  campusId: "",
  phone: "",
  email: "",
  password: "",
  status: "active",
};

export function TeacherFormDialog({ open, onOpenChange, editing, campuses = [], onSubmit }) {
  const [values, setValues] = useState(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [classesList, setClassesList] = useState([]);

  useEffect(() => {
    if (open) {
      void classApi.getClasses().then((res) => {
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setClassesList(list);
      });
    }
  }, [open]);

  useEffect(() => {
    setValues(
      editing
        ? {
            name: editing.name ?? "",
            employeeNo: editing.employeeNo ?? "",
            subject: editing.subject ?? SUBJECTS[0] ?? "General",
            classIds: [...(editing.classIds ?? [])],
            campusId: editing.campusId ?? "",
            phone: editing.phone ?? "",
            email: editing.email ?? "",
            password: "",
            status: editing.status ?? "active",
          }
        : { ...EMPTY, campusId: campuses.length === 1 ? campuses[0].id : "" },
    );
  }, [editing, open]);

  const set = (patch) => setValues((v) => ({ ...v, ...patch }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Teacher" : "Add Teacher"}</DialogTitle>
          <DialogDescription>
            Staff credentials, subject, and login access.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="t-name">Full Name *</Label>
              <Input
                id="t-name"
                value={values.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="Teacher Name"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-email">Email Address *</Label>
              <Input
                id="t-email"
                type="email"
                value={values.email}
                onChange={(e) => set({ email: e.target.value })}
                placeholder="teacher@school.edu"
                required
              />
            </div>

            {/* Custom Password with Eye Toggle */}
            <div className="space-y-1.5">
              <Label htmlFor="t-password">
                {editing ? "Change Password (Optional)" : "Login Password"}
              </Label>
              <div className="relative">
                <Input
                  id="t-password"
                  type={showPassword ? "text" : "password"}
                  value={values.password}
                  onChange={(e) => set({ password: e.target.value })}
                  placeholder={editing ? "Leave blank to keep current" : "e.g. 123456 (or blank for auto)"}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="t-emp">Employee Number</Label>
              <Input
                id="t-emp"
                value={values.employeeNo}
                onChange={(e) => set({ employeeNo: e.target.value })}
                placeholder="EMP-12345 (or auto)"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Primary Subject</Label>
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

            <div className="space-y-1.5">
              <Label htmlFor="t-phone">Contact Number</Label>
              <Input
                id="t-phone"
                value={values.phone}
                onChange={(e) => set({ phone: e.target.value })}
                placeholder="0300-1234567"
              />
            </div>

            {campuses.length > 1 && (
              <div className="space-y-1.5">
                <Label>Campus</Label>
                <Select value={values.campusId} onValueChange={(v) => set({ campusId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select campus" />
                  </SelectTrigger>
                  <SelectContent>
                    {campuses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} · Campus {c.campusNo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={values.status} onValueChange={(v) => set({ status: v })}>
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
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!values.name.trim() || !values.email.trim()} onClick={() => onSubmit(values)}>
            {editing ? "Save Changes" : "Add Teacher"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
