/** ParentFormDialog — add or edit a parent record with contact details. */
import { useEffect, useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
const EMPTY = { name: "", email: "", phone: "", occupation: "" };
export function ParentFormDialog({ open, onOpenChange, editing, onSubmit }) {
  const [values, setValues] = useState(EMPTY);
  useEffect(() => {
    setValues(
      editing
        ? {
            name: editing.name,
            email: editing.email,
            phone: editing.phone,
            occupation: editing.occupation,
          }
        : EMPTY,
    );
  }, [editing, open]);
  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit parent" : "Add parent"}
      description="Contact details and occupation for the parent record."
      footer={
        <Button disabled={!values.name.trim()} onClick={() => onSubmit(values)}>
          {editing ? "Save changes" : "Add parent"}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="p-name">Full name</Label>
          <Input id="p-name" value={values.name} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="p-email">Email</Label>
            <Input
              id="p-email"
              type="email"
              value={values.email}
              onChange={(e) => set({ email: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p-phone">Phone</Label>
            <Input
              id="p-phone"
              value={values.phone}
              onChange={(e) => set({ phone: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-occ">Occupation</Label>
          <Input
            id="p-occ"
            value={values.occupation}
            onChange={(e) => set({ occupation: e.target.value })}
          />
        </div>
      </div>
    </Modal>
  );
}
