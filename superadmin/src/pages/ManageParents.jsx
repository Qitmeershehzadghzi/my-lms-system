/** ManageParents — parent directory with child links, CRUD and backend ID cards. */
import { useMemo, useState } from "react";
import { IdCard as IdCardIcon, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { IdCardDialog } from "@/components/common/IdCardDialog";
import { DataTable } from "@/components/common/DataTable";
import { ParentFormDialog } from "@/components/parents/ParentFormDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { parentApi } from "@/services/parentApi";
import { idCardApi } from "@/services/idCardApi";

/** Maps a backend parentRow into the display shape the UI uses. */
function toRow(p) {
  return {
    ...p,
    children: (p.children ?? []).map((c) => ({
      ...c,
      className: "—", // class names module pending on backend
    })),
    status: p.isActive ? "active" : "inactive",
  };
}

function toCardView(card) {
  return {
    id: card.cardId,
    name: card.name,
    subtitle: card.occupation || "",
    meta: `${card.grNumber ?? ""} · ${card.campus?.name ?? ""}`.replace(/^ · | · $/, ""),
    role: "Parent",
    qr: card.qrCode ?? "",
  };
}

export function ManageParents() {
  const { data: parents, loading, refetch } = useFetch(() => parentApi.getParents(), []);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [cards, setCards] = useState(null);

  const rows = (parents ?? []).map(toRow);

  const openCards = async (ids) => {
    const results = await Promise.all(ids.map((id) => idCardApi.getParentCard(id)));
    const views = results
      .filter((r) => r.success && r.data)
      .map((r) => toCardView(r.data));
    if (!views.length) {
      toast.error("Could not load ID cards from the backend");
      return;
    }
    setCards(views);
  };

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
        className: "w-32 text-right",
        cell: (row) => (
          <div className="flex justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="ID card"
              onClick={() => void openCards([row.id])}
            >
              <IdCardIcon className="size-4" />
            </Button>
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
        subtitle="Guardian records, child links and backend ID cards."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => void openCards(rows.map((r) => r.id))}
              disabled={!rows.length}
            >
              <IdCardIcon className="size-4" /> ID cards
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="size-4" /> Add parent
            </Button>
          </>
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

      <IdCardDialog
        open={!!cards}
        onOpenChange={(open) => !open && setCards(null)}
        title="Parent ID cards"
        cards={cards ?? []}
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
