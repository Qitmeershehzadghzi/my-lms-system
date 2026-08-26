/**
 * StudentFormDialog — add or edit a student record with real Class dropdown
 * and custom password setting (with show/hide eye toggle).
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
import { classApi } from "@/services/classApi";

const EMPTY = {
  name: "",
  guardian: "",
  parentId: "",
  parentEmail: "",
  parentPhone: "",
  classId: "",
  campusId: "",
  phone: "",
  email: "",
  password: "",
  status: "active",
};

export function StudentFormDialog({
  open,
  onOpenChange,
  editing,
  parents = [],
  campuses = [],
  onSubmit,
}) {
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
            guardian: editing.guardian ?? "",
            parentId: editing.parentId ?? "",
            parentEmail: "",
            parentPhone: "",
            classId: editing.classId ?? "",
            campusId: editing.campusId ?? "",
            phone: editing.phone ?? "",
            email: editing.email ?? "",
            password: "",
            status: editing.status ?? "active",
          }
        : {
            ...EMPTY,
            parentId: "",
            guardian: "",
            parentEmail: "",
            parentPhone: "",
            campusId: campuses.length === 1 ? campuses[0].id : "",
          },
    );
  }, [editing, open]);

  const set = (patch) => setValues((v) => ({ ...v, ...patch }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Student" : "Add Student"}</DialogTitle>
          <DialogDescription>
            Personal details, class assignment, and account password.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="s-name">Full Name *</Label>
              <Input
                id="s-name"
                value={values.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="Student full name"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="s-email">Email Address *</Label>
              <Input
                id="s-email"
                type="email"
                value={values.email}
                onChange={(e) => set({ email: e.target.value })}
                placeholder="student@school.edu"
                required
              />
            </div>

            {/* Custom Password Input with Show/Hide Eye */}
            <div className="space-y-1.5">
              <Label htmlFor="s-password">
                {editing ? "Change Password (Optional)" : "Login Password"}
              </Label>
              <div className="relative">
                <Input
                  id="s-password"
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
              <Label htmlFor="s-phone">Contact Number</Label>
              <Input
                id="s-phone"
                value={values.phone}
                onChange={(e) => set({ phone: e.target.value })}
                placeholder="0300-1234567"
              />
            </div>

            {/* Class Dropdown */}
            <div className="space-y-1.5">
              <Label>Select Class</Label>
              <Select value={values.classId || "none"} onValueChange={(v) => set({ classId: v === "none" ? "" : v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose Class" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Class Assigned</SelectItem>
                  {classesList.map((c) => (
                    <SelectItem key={c.id || c._id} value={c.id || c._id}>
                      {c.name} ({c.grade}-{c.section || "A"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              <Label>Linked Parent</Label>
              <Select
                value={values.parentId || "none"}
                onValueChange={(v) => {
                  if (v === "none") {
                    set({ parentId: "", guardian: "" });
                  } else {
                    const p = parents.find((x) => x.id === v);
                    set({ parentId: v, guardian: p?.name ?? "" });
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select parent" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Create / Unlinked</SelectItem>
                  {parents.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="s-guardian">Guardian Name</Label>
              <Input
                id="s-guardian"
                value={values.guardian}
                onChange={(e) => set({ guardian: e.target.value })}
                placeholder="Father or Guardian Name"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="s-parent-email">Parent Email (Optional)</Label>
              <Input
                id="s-parent-email"
                type="email"
                value={values.parentEmail}
                onChange={(e) => set({ parentEmail: e.target.value })}
                placeholder="parent@email.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="s-parent-phone">Parent Phone (Optional)</Label>
              <Input
                id="s-parent-phone"
                value={values.parentPhone}
                onChange={(e) => set({ parentPhone: e.target.value })}
                placeholder="+92 3xx xxxxxxx"
              />
            </div>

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
            {editing ? "Save Changes" : "Add Student"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
