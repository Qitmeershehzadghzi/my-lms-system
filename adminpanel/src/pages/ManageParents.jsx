/** ManageParents — parent directory with child links, CRUD, password reset, and contact records. */
import { useMemo, useState } from "react";
import { KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { ParentFormDialog } from "@/components/parents/ParentFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const [resetTarget, setResetTarget] = useState(null);
  const [tempPassword, setTempPassword] = useState("");
  const [customPasswordInput, setCustomPasswordInput] = useState("");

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

  const doResetPassword = async () => {
    if (!resetTarget) return;
    const res = await parentApi.resetPassword(
      resetTarget.id,
      customPasswordInput ? { password: customPasswordInput } : {}
    );
    if (!res.success) {
      toast.error(res.message || "Could not reset password");
      setResetTarget(null);
      return;
    }
    setTempPassword(res.data?.tempPassword || customPasswordInput || "Password updated");
    setResetTarget(null);
    setCustomPasswordInput("");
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
              title="Reset password"
              onClick={() => setResetTarget(row)}
            >
              <KeyRound className="size-4 text-warning" />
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
        subtitle="Guardian records, student linkages, login credentials, and contact details."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="size-4 mr-2" /> Add Parent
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

      <Modal
        open={!!resetTarget}
        onOpenChange={(open) => {
          if (!open) {
            setResetTarget(null);
            setCustomPasswordInput("");
          }
        }}
        title={`Reset Password — ${resetTarget?.name ?? ""}`}
        description="Set a custom password or leave blank to auto-generate."
        footer={
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setResetTarget(null)}>Cancel</Button>
            <Button onClick={() => void doResetPassword()}>Update Password</Button>
          </div>
        }
      >
        <div className="space-y-3 py-2">
          <Label htmlFor="custom-parent-pw">New Password (Optional)</Label>
          <Input
            id="custom-parent-pw"
            type="text"
            placeholder="e.g. 123456 (Leave blank to auto-generate)"
            value={customPasswordInput}
            onChange={(e) => setCustomPasswordInput(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            If left blank, the system generates a secure temporary password.
          </p>
        </div>
      </Modal>

      <Modal
        open={!!tempPassword}
        onOpenChange={(open) => !open && setTempPassword("")}
        title="Password Updated"
        description="Share this login password with the parent."
        footer={<Button onClick={() => setTempPassword("")}>Done</Button>}
      >
        <div className="rounded-lg border border-border bg-muted/40 p-4 text-center">
          <p className="font-mono text-lg font-semibold">{tempPassword}</p>
        </div>
      </Modal>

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
