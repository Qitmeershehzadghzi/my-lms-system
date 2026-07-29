/** AdminUsersCard — list, add and remove admin panel users. */
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { settingsApi } from "@/services/settingsApi";
import type { AdminUser } from "@/utils/seedData";
import { formatDate } from "@/utils/formatters";

interface Props {
  admins: AdminUser[];
  onChanged: () => void;
}

export function AdminUsersCard({ admins, onChanged }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AdminUser["role"]>("Admin");
  const [removing, setRemoving] = useState<AdminUser | null>(null);

  const add = async () => {
    const res = await settingsApi.addAdmin({ name, email, role });
    toast.success(res.message, { description: email });
    setName("");
    setEmail("");
    onChanged();
  };

  return (
    <section className="surface-card p-5">
      <h2 className="font-display text-xl font-semibold">Admin users</h2>
      <p className="mb-4 text-sm text-muted-foreground">People who can sign in to this admin panel.</p>

      <ul className="mb-4 divide-y divide-border rounded-lg border border-border">
        {admins.map((u) => (
          <li key={u.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{u.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {u.email} · added {formatDate(u.addedAt)}
              </p>
            </div>
            <Badge variant="secondary" className="font-normal">
              {u.role}
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove admin"
              className="text-destructive"
              onClick={() => setRemoving(u)}
              disabled={u.role === "Super Admin"}
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>

      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_140px_auto]">
        <Input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Select value={role} onValueChange={(v) => setRole(v as AdminUser["role"])}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Admin">Admin</SelectItem>
            <SelectItem value="Viewer">Viewer</SelectItem>
            <SelectItem value="Super Admin">Super Admin</SelectItem>
          </SelectContent>
        </Select>
        <Button onClick={add} disabled={!name.trim() || !email.trim()}>
          <Plus className="size-4" /> Add
        </Button>
      </div>

      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name}?`}
        description="They will lose access to the admin panel immediately."
        onConfirm={async () => {
          if (!removing) return;
          const res = await settingsApi.removeAdmin(removing.id);
          toast.success(res.message ?? "Admin removed", { description: removing.name });
          setRemoving(null);
          onChanged();
        }}
      />
    </section>
  );
}
