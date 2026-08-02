/** ManageStudents — searchable roster with CRUD, QR ID cards and bulk actions. */
import { useMemo, useState } from "react";
import { Download, IdCard as IdCardIcon, Pencil, Plus, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { IdCardDialog } from "@/components/common/IdCardDialog";
import { DataTable } from "@/components/common/DataTable";
import { StudentFormDialog } from "@/components/students/StudentFormDialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";
import { parentApi } from "@/services/parentApi";
import { studentApi } from "@/services/studentApi";
import { downloadCsv } from "@/utils/formatters";
export function ManageStudents() {
  const [classId, setClassId] = useState("all");
  const [status, setStatus] = useState("all");
  const { data: classes } = useFetch(() => classApi.getClasses(), []);
  const { data: parents } = useFetch(() => parentApi.getParents(), []);
  const {
    data: students,
    loading,
    refetch,
  } = useFetch(() => studentApi.getStudents({ classId, status }), [classId, status]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [cards, setCards] = useState(null);
  const rows = students ?? [];
  const toCard = (s) => ({
    id: s.id,
    name: s.name,
    subtitle: s.className,
    meta: `Roll ${s.rollNo}`,
    role: "Student",
  });
  const handleSubmit = async (values) => {
    const res = editing
      ? await studentApi.updateStudent(editing.id, values)
      : await studentApi.createStudent(values);
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };
  const handleDelete = async () => {
    if (!deleting) return;
    const res = await studentApi.deleteStudent(deleting.id);
    toast.success(res.message, { description: deleting.name });
    setDeleting(null);
    void refetch();
  };
  const exportList = () => {
    downloadCsv(
      "students.csv",
      rows.map((s) => ({
        rollNo: s.rollNo,
        name: s.name,
        class: s.className,
        guardian: s.guardian,
        phone: s.phone,
        email: s.email,
        status: s.status,
      })),
    );
    toast.success("Student list exported");
  };
  const columns = useMemo(
    () => [
      {
        key: "name",
        header: "Student",
        sortable: true,
        cell: (row) => (
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-muted-foreground">
              {row.rollNo} · Guardian: {row.guardian}
            </p>
          </div>
        ),
      },
      { key: "className", header: "Class", sortable: true },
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
      {
        key: "status",
        header: "Status",
        sortable: true,
        cell: (row) => <StatusBadge status={row.status} />,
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
              aria-label="ID card"
              onClick={() => setCards([toCard(row)])}
            >
              <IdCardIcon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit student"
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
              aria-label="Delete student"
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
        title="Manage Students"
        subtitle="Enrollment records, QR identity cards and contact details."
        actions={
          <>
            <Button variant="outline" onClick={exportList}>
              <Download className="size-4" /> Export list
            </Button>
            <Button
              variant="outline"
              onClick={() => setCards(rows.map(toCard))}
              disabled={!rows.length}
            >
              <Printer className="size-4" /> Print ID cards
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Add student
            </Button>
          </>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by name or roll number…"
        emptyTitle="No students found"
        emptyDescription="Adjust the filters or add a new student."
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

      <StudentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        classes={classes ?? []}
        parents={parents ?? []}
        onSubmit={handleSubmit}
      />

      <IdCardDialog
        open={!!cards}
        onOpenChange={(open) => !open && setCards(null)}
        title="Student ID cards"
        cards={cards ?? []}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remove ${deleting?.name}?`}
        description="This permanently removes the student and their QR identity."
        onConfirm={handleDelete}
      />
    </div>
  );
}
