/** ManageClasses — class list with CRUD dialogs and roster drawer. */
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { DataTable, type Column } from "@/components/tables/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ClassFormDialog, type ClassFormValues } from "@/components/classes/ClassFormDialog";
import { ClassRosterSheet } from "@/components/classes/ClassRosterSheet";
import { useFetch } from "@/hooks/useFetch";
import { classApi, type ClassWithStats } from "@/services/classApi";
import { teacherApi } from "@/services/teacherApi";
import { studentApi } from "@/services/studentApi";

export function ManageClasses() {
  const { data: classes, loading, refetch } = useFetch(() => classApi.getClasses(), []);
  const { data: teachers } = useFetch(() => teacherApi.getTeachers(), []);
  const { data: students } = useFetch(() => studentApi.getStudents(), []);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ClassWithStats | null>(null);
  const [deleting, setDeleting] = useState<ClassWithStats | null>(null);
  const [roster, setRoster] = useState<ClassWithStats | null>(null);

  const handleSubmit = async (values: ClassFormValues) => {
    const res = editing
      ? await classApi.updateClass(editing.id, values)
      : await classApi.createClass(values);
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await classApi.deleteClass(deleting.id);
    toast.success(res.message, { description: `${deleting.name} removed from the institute.` });
    setDeleting(null);
    void refetch();
  };

  const columns: Column<ClassWithStats>[] = [
    {
      key: "name",
      header: "Class",
      sortable: true,
      cell: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">
            {row.level} · {row.room}
          </p>
        </div>
      ),
    },
    { key: "studentCount", header: "Students", sortable: true },
    {
      key: "teacherNames",
      header: "Assigned teachers",
      value: (row) => row.teacherNames.join(", "),
      cell: (row) =>
        row.teacherNames.length ? (
          <div className="flex flex-wrap gap-1">
            {row.teacherNames.map((n) => (
              <Badge key={n} variant="secondary" className="font-normal">
                {n}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground">Unassigned</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "w-28 text-right",
      cell: (row) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Edit class"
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
            aria-label="Delete class"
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
        title="Manage Classes"
        subtitle="Sections, assigned teachers and enrolled student counts."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4" /> Add class
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={classes ?? []}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search classes…"
        emptyTitle="No classes yet"
        emptyDescription="Create your first class to start enrolling students."
        onRowClick={(row) => setRoster(row)}
      />

      <ClassFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        teachers={teachers ?? []}
        onSubmit={handleSubmit}
      />

      <ClassRosterSheet
        klass={roster}
        students={students ?? []}
        onOpenChange={(open) => !open && setRoster(null)}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name}?`}
        description="This removes the class from the institute. Students will need reassignment."
        onConfirm={handleDelete}
      />
    </div>
  );
}
