/** ExamFormDialog — create or edit an exam schedule entry. */
import { useEffect, useState } from "react";
import { Modal } from "@/components/common/Modal";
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
const TERMS = ["Term 1", "Term 2"];
export function ExamFormDialog({ open, onOpenChange, editing, onSubmit }) {
  const [values, setValues] = useState({ name: "", term: TERMS[0], date: "" });
  useEffect(() => {
    setValues(
      editing
        ? { name: editing.name, term: editing.term, date: editing.date }
        : { name: "", term: TERMS[0], date: new Date().toISOString().slice(0, 10) },
    );
  }, [editing, open]);
  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit exam" : "Schedule exam"}
      description="Exam name, term and start date for the academic calendar."
      footer={
        <Button disabled={!values.name.trim() || !values.date} onClick={() => onSubmit(values)}>
          {editing ? "Save changes" : "Create exam"}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="e-name">Exam name</Label>
          <Input
            id="e-name"
            value={values.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="e.g. Term 2 Final"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Term</Label>
            <Select value={values.term} onValueChange={(v) => set({ term: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TERMS.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="e-date">Start date</Label>
            <Input
              id="e-date"
              type="date"
              value={values.date}
              onChange={(e) => set({ date: e.target.value })}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
