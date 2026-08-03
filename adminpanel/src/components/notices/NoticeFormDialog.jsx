/** NoticeFormDialog — compose or edit a school announcement. */
import { useEffect, useState } from "react";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NOTICE_CATEGORIES } from "@/utils/constants";
export function NoticeFormDialog({ open, onOpenChange, editing, classes, onSubmit }) {
  const [values, setValues] = useState({
    title: "",
    body: "",
    category: NOTICE_CATEGORIES[0],
    audience: "all",
    author: "School Office",
  });
  useEffect(() => {
    setValues({
      title: editing?.title ?? "",
      body: editing?.body ?? "",
      category: editing?.category ?? NOTICE_CATEGORIES[0],
      audience: editing?.audience ?? "all",
      author: editing?.author ?? "School Office",
    });
  }, [editing, open]);
  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit notice" : "New notice"}
      description="Announcements appear in the portal for students, teachers and parents."
      size="lg"
      footer={
        <Button
          disabled={!values.title.trim() || !values.body.trim()}
          onClick={() => onSubmit(values)}
        >
          {editing ? "Save changes" : "Publish notice"}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="n-title">Title</Label>
          <Input
            id="n-title"
            value={values.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="n-body">Message</Label>
          <Textarea
            id="n-body"
            rows={4}
            value={values.body}
            onChange={(e) => set({ body: e.target.value })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select value={values.category} onValueChange={(v) => set({ category: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NOTICE_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c} className="capitalize">
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Audience</Label>
            <Select value={values.audience} onValueChange={(v) => set({ audience: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All school</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="n-author">Author</Label>
            <Input
              id="n-author"
              value={values.author}
              onChange={(e) => set({ author: e.target.value })}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}
