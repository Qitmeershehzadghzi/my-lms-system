/** ExamSchedule — create, edit and publish exams on the academic calendar. */
import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable } from "@/components/common/DataTable";
import { ExamFormDialog } from "@/components/exams/ExamFormDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { examApi } from "@/services/examApi";
import { formatDate } from "@/utils/formatters";
export function ExamSchedule() {
  const { data: exams, loading, refetch } = useFetch(() => examApi.getExams(), []);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const rows = exams ?? [];
  const handleSubmit = async (values) => {
    const res = editing
      ? await examApi.updateExam(editing.id, values)
      : await examApi.createExam({ ...values, published: false });
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };
  const togglePublish = async (row) => {
    const res = await examApi.setPublished(row.id, !row.published);
    toast.success(row.published ? "Exam unpublished" : "Exam published to students");
    if (res.data) void refetch();
  };
  const handleDelete = async () => {
    if (!deleting) return;
    const res = await examApi.deleteExam(deleting.id);
    toast.success(res.message, { description: deleting.name });
    setDeleting(null);
    void refetch();
  };
  const columns = [
    {
      key: "name",
      header: "Exam",
      sortable: true,
      cell: (row) => <p className="font-medium">{row.name}</p>,
    },
    { key: "term", header: "Term", sortable: true },
    { key: "date", header: "Start date", sortable: true, cell: (row) => formatDate(row.date) },
    {
      key: "resultCount",
      header: "Results",
      sortable: true,
      cell: (row) => <span className="text-muted-foreground">{row.resultCount} marks</span>,
    },
    {
      key: "published",
      header: "Status",
      sortable: true,
      cell: (row) =>
        row.published ? (
          <Badge className="gap-1 bg-primary-soft text-primary">
            <Check className="size-3" /> Published
          </Badge>
        ) : (
          <Badge variant="secondary">Draft</Badge>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "w-36 text-right",
      cell: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle publish"
            className={row.published ? "text-destructive" : "text-primary"}
            onClick={() => togglePublish(row)}
          >
            {row.published ? <X className="size-4" /> : <Check className="size-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Edit exam"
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
            aria-label="Delete exam"
            className="text-destructive"
            onClick={() => setDeleting(row)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];
  return (
    <div>
      <PageHeader
        title="Exam Schedule"
        subtitle="Plan exams per term and publish them to students and teachers."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" /> Schedule exam
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchable={false}
        emptyTitle="No exams scheduled"
        emptyDescription="Create your first exam to start collecting results."
      />

      <ExamFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="All results recorded for this exam will be removed."
        onConfirm={handleDelete}
      />
    </div>
  );
}
