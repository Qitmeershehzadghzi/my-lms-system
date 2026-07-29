/** ManageTeachers — staff directory with CRUD and QR ID cards. */
import { useMemo, useState } from "react";
import { Download, IdCard as IdCardIcon, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { IdCardDialog } from "@/components/common/IdCardDialog";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { TeacherFormDialog, type TeacherFormValues } from "@/components/teachers/TeacherFormDialog";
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
import { teacherApi, type TeacherWithClasses } from "@/services/teacherApi";
import { downloadCsv } from "@/utils/formatters";
import type { IdCardData } from "@/components/common/IdCard";

export function ManageTeachers() {
  const [classId, setClassId] = useState("all");
  const [status, setStatus] = useState("all");

  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const { data: teachers, loading, refetch } = useFetch(
    () => teacherApi.getTeachers({ classId, status }),
    [classId, status],
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherWithClasses | null>(null);
  const [deleting, setDeleting] = useState<TeacherWithClasses | null>(null);
  const [cards, setCards] = useState<IdCardData[] | null>(null);

  const rows = teachers ?? [];

  const toCard = (t: TeacherWithClasses): IdCardData => ({
    id: t.id,
    name: t.name,
    subtitle: t.subject,
    meta: `${t.employeeNo} · ${t.classNames.join(", ") || "No class"}`,
    role: "Teacher",
  });

  const handleSubmit = async (values: TeacherFormValues) => {
    const res = editing
      ? await teacherApi.updateTeacher(editing.id, values)
      : await teacherApi.createTeacher(values);
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await teacherApi.deleteTeacher(deleting.id);
    toast.success(res.message, { description: deleting.name });
    setDeleting(null);
    void refetch();
  };

  const columns: Column<TeacherWithClasses>[] = useMemo(
    () => [
      {
        key: "name",
        header: "Teacher",
        sortable: true,
        cell: (row) => (
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-muted-foreground">{row.employeeNo}</p>
          </div>
        ),
      },
      { key: "subject", header: "Subject", sortable: true },
      {
        key: "classNames",
        header: "Classes",
        value: (row) => row.classNames.join(", "),
        cell: (row) => (
          <div className="flex flex-wrap gap-1">
            {row.classNames.length ? (
              row.classNames.map((n) => (
                <Badge key={n} variant="secondary" className="font-normal">
                  {n}
                </Badge>
              ))
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
        ),
      },
      {
        key: "phone",
        header: "Contact",
        cell: (row) => (
          <div className="text-xs">
            <p>{row.phone}</p>
            <p className="text-muted-foreground">{row.email}</p>
          </div>
        ),
      },
      { key: "status", header: "Status", sortable: true, cell: (row) => <StatusBadge status={row.status} /> },
      {
        key: "actions",
        header: "",
        className: "w-36 text-right",
        cell: (row) => (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" aria-label="ID card" onClick={() => setCards([toCard(row)])}>
              <IdCardIcon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit teacher"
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
              aria-label="Delete teacher"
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
        title="Manage Teachers"
        subtitle="Teaching staff, subject specialisation and class assignments."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                downloadCsv(
                  "teachers.csv",
                  rows.map((t) => ({
                    employeeNo: t.employeeNo,
                    name: t.name,
                    subject: t.subject,
                    classes: t.classNames.join(" | "),
                    phone: t.phone,
                    email: t.email,
                    status: t.status,
                  })),
                );
                toast.success("Teacher list exported");
              }}
            >
              <Download className="size-4" /> Export list
            </Button>
            <Button variant="outline" onClick={() => setCards(rows.map(toCard))} disabled={!rows.length}>
              <Printer className="size-4" /> Print ID cards
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Add teacher
            </Button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by name or employee number…"
        emptyTitle="No teachers found"
        emptyDescription="Adjust the filters or add a new teacher."
        toolbar={
          <div className="flex gap-2">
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
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />

      <TeacherFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        classes={classes ?? []}
        onSubmit={handleSubmit}
      />

      <IdCardDialog
        open={!!cards}
        onOpenChange={(open) => !open && setCards(null)}
        title="Teacher ID cards"
        cards={cards ?? []}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remove ${deleting?.name}?`}
        description="This permanently removes the teacher record and class assignments."
        onConfirm={handleDelete}
      />
    </div>
  );
}
