/** ContentFormDialog — edit metadata for a library file (or add a new one). */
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
import { CONTENT_TYPES, type ApprovalStatus, type ContentType } from "@/utils/constants";
import type { ContentWithClass } from "@/services/contentApi";

export interface ContentFormValues {
  title: string;
  type: ContentType;
  classId: string;
  uploadedBy: string;
  sizeKb: number;
  approval: ApprovalStatus;
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editing: ContentWithClass | null;
  classes: { id: string; name: string }[];
  onSubmit: (values: ContentFormValues) => void;
}

export function ContentFormDialog({ open, onOpenChange, editing, classes, onSubmit }: Props) {
  const [values, setValues] = useState<ContentFormValues>({
    title: "",
    type: "notes",
    classId: "",
    uploadedBy: "",
    sizeKb: 500,
    approval: "pending",
  });

  useEffect(() => {
    setValues({
      title: editing?.title ?? "",
      type: (editing?.type ?? "notes") as ContentType,
      classId: editing?.classId ?? classes[0]?.id ?? "",
      uploadedBy: editing?.uploadedBy ?? "Institute Admin",
      sizeKb: editing?.sizeKb ?? 500,
      approval: (editing?.approval ?? "pending") as ApprovalStatus,
    });
  }, [editing, open, classes]);

  const set = (patch: Partial<ContentFormValues>) => setValues((v) => ({ ...v, ...patch }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit content" : "Add content"}</DialogTitle>
          <DialogDescription>Metadata for notes, papers, books and audio lessons.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="c-title">Title</Label>
            <Input id="c-title" value={values.title} onChange={(e) => set({ title: e.target.value })} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={values.type} onValueChange={(v) => set({ type: v as ContentType })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTENT_TYPES.map((t) => (
                    <SelectItem key={t} value={t} className="capitalize">
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              <Label htmlFor="c-by">Uploaded by</Label>
              <Input id="c-by" value={values.uploadedBy} onChange={(e) => set({ uploadedBy: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Approval</Label>
              <Select value={values.approval} onValueChange={(v) => set({ approval: v as ApprovalStatus })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={!values.title.trim() || !values.classId} onClick={() => onSubmit(values)}>
            {editing ? "Save changes" : "Add content"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
