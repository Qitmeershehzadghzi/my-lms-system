/** ManageContent — learning library with filters, approvals and CRUD. */
import { useMemo, useState } from "react";
import { Check, Download, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { ContentFormDialog, type ContentFormValues } from "@/components/content/ContentFormDialog";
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
import { contentApi, type ContentWithClass } from "@/services/contentApi";
import { CONTENT_TYPES } from "@/utils/constants";
import { formatDate } from "@/utils/formatters";

export function ManageContent() {
  const [classId, setClassId] = useState("all");
  const [type, setType] = useState("all");
  const [approval, setApproval] = useState("all");

  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const { data: files, loading, refetch } = useFetch(
    () => contentApi.getContent({ classId, type, approval }),
    [classId, type, approval],
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ContentWithClass | null>(null);
  const [deleting, setDeleting] = useState<ContentWithClass | null>(null);

  const rows = files ?? [];

  const handleSubmit = async (values: ContentFormValues) => {
    const res = editing
      ? await contentApi.updateContent(editing.id, values)
      : await contentApi.createContent(values);
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };

  const setApprovalFor = async (row: ContentWithClass, next: "approved" | "rejected") => {
    await contentApi.setApproval(row.id, next);
    toast.success(next === "approved" ? "Content approved" : "Content rejected", {
      description: row.title,
    });
    void refetch();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await contentApi.deleteContent(deleting.id);
    toast.success(res.message, { description: deleting.title });
    setDeleting(null);
    void refetch();
  };

  const columns: Column<ContentWithClass>[] = useMemo(
    () => [
      {
        key: "title",
        header: "File",
        sortable: true,
        cell: (row) => (
          <div>
            <p className="font-medium">{row.title}</p>
            <p className="text-xs text-muted-foreground">
              {row.uploadedBy} · {(row.sizeKb / 1024).toFixed(1)} MB
            </p>
          </div>
        ),
      },
      {
        key: "type",
        header: "Type",
        sortable: true,
        cell: (row) => (
          <Badge variant="secondary" className="font-normal capitalize">
            {row.type}
          </Badge>
        ),
      },
      { key: "className", header: "Class", sortable: true },
      { key: "uploadedAt", header: "Uploaded", sortable: true, cell: (row) => formatDate(row.uploadedAt) },
      {
        key: "approval",
        header: "Approval",
        sortable: true,
        cell: (row) => <StatusBadge status={row.approval} />,
      },
      {
        key: "actions",
        header: "",
        className: "w-48 text-right",
        cell: (row) => (
          <div className="flex justify-end gap-1">
            {row.approval !== "approved" && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Approve"
                className="text-primary"
                onClick={() => setApprovalFor(row, "approved")}
              >
                <Check className="size-4" />
              </Button>
            )}
            {row.approval !== "rejected" && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Reject"
                className="text-destructive"
                onClick={() => setApprovalFor(row, "rejected")}
              >
                <X className="size-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Download"
              onClick={() => toast.success("Download started", { description: row.title })}
            >
              <Download className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit metadata"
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
              aria-label="Delete file"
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
        title="Manage Content"
        subtitle="Notes, past papers, books and audio lessons shared with classes."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" /> Add content
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        pageSize={10}
        searchPlaceholder="Search library…"
        emptyTitle="No content found"
        emptyDescription="Adjust the filters or upload new material."
        toolbar={
          <div className="flex flex-wrap gap-2">
            <Select value={classId} onValueChange={setClassId}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Class" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All classes</SelectItem>
                {(classes ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {CONTENT_TYPES.map((t) => (
                  <SelectItem key={t} value={t} className="capitalize">
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={approval} onValueChange={setApproval}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Approval" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      <ContentFormDialog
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
        description="Students will immediately lose access to this file."
        onConfirm={handleDelete}
      />
    </div>
  );
}
