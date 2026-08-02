/** Notices — create, edit and delete announcements for the whole school or a class. */
import { useMemo, useState } from "react";
import { Megaphone, Pin, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/common/DataTable";
import { NoticeFormDialog } from "@/components/notices/NoticeFormDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { noticeApi } from "@/services/noticeApi";
import { formatDateTime } from "@/utils/formatters";
export function Notices() {
  const [category, setCategory] = useState("all");
  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const {
    data: notices,
    loading,
    refetch,
  } = useFetch(() => noticeApi.getNotices({ category }), [category]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const rows = notices ?? [];
  const handleSubmit = async (values) => {
    const res = editing
      ? await noticeApi.updateNotice(editing.id, values)
      : await noticeApi.createNotice(values);
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };
  const togglePin = async (row) => {
    const res = await noticeApi.updateNotice(row.id, { pinned: !row.pinned });
    toast.success(row.pinned ? "Notice unpinned" : "Notice pinned");
    if (res.data) void refetch();
  };
  const handleDelete = async () => {
    if (!deleting) return;
    const res = await noticeApi.deleteNotice(deleting.id);
    toast.success(res.message, { description: deleting.title });
    setDeleting(null);
    void refetch();
  };
  const columns = useMemo(
    () => [
      {
        key: "title",
        header: "Notice",
        sortable: true,
        cell: (row) => (
          <div className="max-w-md">
            <p className="flex items-center gap-1.5 font-medium">
              {row.pinned ? <Pin className="size-3.5 text-primary" /> : null}
              {row.title}
            </p>
            <p className="line-clamp-2 text-xs text-muted-foreground">{row.body}</p>
          </div>
        ),
      },
      {
        key: "category",
        header: "Category",
        sortable: true,
        cell: (row) => (
          <Badge variant="secondary" className="font-normal capitalize">
            {row.category}
          </Badge>
        ),
      },
      { key: "audienceLabel", header: "Audience", sortable: true },
      { key: "author", header: "Author", sortable: true },
      {
        key: "createdAt",
        header: "Posted",
        sortable: true,
        cell: (row) => formatDateTime(row.createdAt),
      },
      {
        key: "actions",
        header: "",
        className: "w-28 text-right",
        cell: (row) => (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Pin notice"
              onClick={() => togglePin(row)}
            >
              <Pin className={row.pinned ? "size-4 text-primary" : "size-4"} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit notice"
              onClick={() => {
                setEditing(row);
                setFormOpen(true);
              }}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete notice"
              className="text-destructive"
              onClick={() => setDeleting(row)}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        ),
      },
    ],
    [],
  );
  return (
    <div>
      <PageHeader
        title="Notices"
        subtitle="Announcements shown to students, teachers and parents."
        actions={
          <>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="general">General</SelectItem>
                <SelectItem value="exam">Exam</SelectItem>
                <SelectItem value="fee">Fee</SelectItem>
                <SelectItem value="event">Event</SelectItem>
              </SelectContent>
            </Select>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> New notice
            </Button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={10}
        searchPlaceholder="Search notices…"
        emptyTitle="No notices yet"
        emptyDescription="Publish your first announcement to the school or a class."
        toolbar={
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <Megaphone className="size-4" /> {rows.length} published
          </span>
        }
      />

      <NoticeFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        classes={classes ?? []}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete "${deleting?.title}"?`}
        description="The announcement will disappear from all portals."
        onConfirm={handleDelete}
      />
    </div>
  );
}
