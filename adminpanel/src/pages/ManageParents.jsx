/** ManageParents — parent directory with child links, CRUD and contact records. */
import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { ParentFormDialog } from "@/components/parents/ParentFormDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { parentApi } from "@/services/parentApi";

/** Maps a backend parentRow into the display shape the UI uses. */
function toRow(p) {
  return {
    ...p,
    children: (p.children ?? []).map((c) => ({
      ...c,
      className: "—",
    })),
    status: p.isActive ? "active" : "inactive",
  };
}

export function ManageParents() {
  const { data: parents, loading, refetch } = useFetch(() => parentApi.getParents(), []);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const rows = (parents ?? []).map(toRow);

  const handleSubmit = async (values) => {
    const res = editing
      ? await parentApi.updateParent(editing.id, values)
      : await parentApi.createParent(values);
    if (!res.success) {
      toast.error(res.message || "Could not save parent");
      return;
    }
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await parentApi.deleteParent(deleting.id);
    if (!res.success) {
      toast.error(res.message || "Could not delete parent");
      return;
    }
    toast.success(res.message, { description: deleting.name });
    setDeleting(null);
    void refetch();
  };

  const columns = useMemo(
    () => [
      {
        key: "name",
        header: "Parent",
        sortable: true,
        cell: (row) => (
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-muted-foreground">
              {row.occupation || "—"} · {row.email}
            </p>
          </div>
        ),
      },
      {
        key: "phone",
        header: "Contact",
        cell: (row) => <span className="text-sm">{row.phone || "—"}</span>,
      },
      {
        key: "children",
        header: "Children",
        value: (row) => row.children.map((c) => c.name).join(", "),
        cell: (row) =>
          row.children.length ? (
            <div className="flex flex-wrap gap-1">
              {row.children.map((c) => (
                <Badge key={c.id} variant="secondary" className="font-normal">
                  {c.name} · {c.grNumber || "GR pending"}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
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
        className: "w-24 text-right",
        cell: (row) => (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit parent"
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
              aria-label="Delete parent"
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
        title="Manage Parents"
        subtitle="Guardian records, student linkages, and contact details."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4 mr-2" /> Add parent
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by parent, email or child name…"
        emptyTitle="No parents found"
        emptyDescription="Add a parent to link them to students."
      />

      <ParentFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remove ${deleting?.name}?`}
        description="Their link to enrolled children will be removed."
        onConfirm={handleDelete}
      />
    </div>
  );
}
