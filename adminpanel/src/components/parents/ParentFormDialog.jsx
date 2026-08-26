/**
 * ParentFormDialog — add or edit a parent record with contact details and login password.
 */
import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const EMPTY = { name: "", email: "", phone: "", password: "", occupation: "" };

export function ParentFormDialog({ open, onOpenChange, editing, onSubmit }) {
  const [values, setValues] = useState(EMPTY);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setValues(
      editing
        ? {
            name: editing.name ?? "",
            email: editing.email ?? "",
            phone: editing.phone ?? "",
            password: "",
            occupation: editing.occupation ?? "",
          }
        : EMPTY,
    );
  }, [editing, open]);

  const set = (patch) => setValues((v) => ({ ...v, ...patch }));

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit Parent" : "Add Parent"}
      description="Contact details, login password, and account information."
      footer={
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!values.name.trim()} onClick={() => onSubmit(values)}>
            {editing ? "Save Changes" : "Add Parent"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="p-name">Full Name *</Label>
          <Input
            id="p-name"
            value={values.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="Parent / Guardian Name"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="p-email">Email Address</Label>
            <Input
              id="p-email"
              type="email"
              value={values.email}
              onChange={(e) => set({ email: e.target.value })}
              placeholder="parent@email.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-phone">Phone Number</Label>
            <Input
              id="p-phone"
              value={values.phone}
              onChange={(e) => set({ phone: e.target.value })}
              placeholder="0300-1234567"
            />
          </div>
        </div>

        {/* Custom Password Input with Eye Toggle */}
        <div className="space-y-1.5">
          <Label htmlFor="p-password">
            {editing ? "Change Password (Optional)" : "Login Password"}
          </Label>
          <div className="relative">
            <Input
              id="p-password"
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
          <Label htmlFor="p-occ">Occupation (Optional)</Label>
          <Input
            id="p-occ"
            value={values.occupation}
            onChange={(e) => set({ occupation: e.target.value })}
            placeholder="e.g. Engineer, Business"
          />
        </div>
      </div>
    </Modal>
  );
}
