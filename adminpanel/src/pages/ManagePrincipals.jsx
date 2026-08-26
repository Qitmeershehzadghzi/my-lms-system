/** ManagePrincipals — ADMIN/SuperAdmin principal management via the backend
 *  /principals routes: list, create, edit, delete, status, reset-password,
 *  id-card. */
import { useEffect, useMemo, useState } from "react";
import { Eye, EyeOff, IdCard as IdCardIcon, KeyRound, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { IdCardDialog } from "@/components/common/IdCardDialog";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFetch } from "@/hooks/useFetch";
import { principalApi } from "@/services/principalApi";
import { idCardApi } from "@/services/idCardApi";
import { schoolApi } from "@/services/schoolApi";
import { useAuth } from "@/hooks/useAuth";

const EMPTY = {
  name: "",
  email: "",
  password: "",
  phone: "",
  campusId: "",
  department: "",
  designation: "Principal",
};

function toRow(p) {
  return {
    ...p,
    status: p.isActive ? "active" : "inactive",
    campusName: p.campus?.name ?? "—",
  };
}

function toCardView(card, defaultSchool) {
  return {
    id: card.cardId,
    name: card.name,
    subtitle: card.designation || card.department || "",
    meta: `${card.grNumber ?? ""} · ${card.campus?.name ?? ""}`.replace(/^ · | · $/, ""),
    role: "Principal",
    qr: card.qrCode ?? "",
    schoolName: card.school?.name || defaultSchool?.name || defaultSchool?.schoolName || "",
    schoolCode: card.school?.code || defaultSchool?.code || "",
    schoolTagline: card.school?.tagline || defaultSchool?.tagline || "",
  };
}

export function ManagePrincipals() {
  const { admin, activeSchool } = useAuth();
  const schoolContext = activeSchool || admin?.school;
  const { data: principals, loading, refetch } = useFetch(() => principalApi.getPrincipals(), []);
  const [schoolId, setSchoolId] = useState(null);
  const { data: campuses, refetch: refetchCampuses } = useFetch(
    () => schoolApi.getCampuses(schoolId || "mine"),
    [schoolId],
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [cards, setCards] = useState(null);
  const [values, setValues] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [creatingCampus, setCreatingCampus] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [tempPassword, setTempPassword] = useState("");

  const rows = (principals ?? []).map(toRow);

  // Resolve the actor's school id (admins may only manage their own).
  useEffect(() => {
    if (admin?.schoolId) {
      setSchoolId(admin.schoolId);
    } else if (admin) {
      void schoolApi.getSchools().then((res) => {
        if (res?.success && res.data?.length) {
          setSchoolId(res.data[0].id);
        }
      });
    }
  }, [admin]);

  // Auto-select the first campus whenever campuses arrive and campusId is unselected.
  useEffect(() => {
    if ((campuses ?? []).length > 0 && !values.campusId) {
      setValues((v) => ({ ...v, campusId: campuses[0].id }));
    }
  }, [campuses]);

  const openForm = (row) => {
    const firstCampusId = (campuses ?? [])[0]?.id ?? "";
    if (row) {
      setEditing(row);
      setValues({
        name: row.name ?? "",
        email: row.email ?? "",
        phone: row.phone ?? "",
        campusId: row.campusId ?? row.campus?.id ?? firstCampusId,
        department: row.department ?? "",
        designation: row.designation ?? "Principal",
      });
    } else {
      setEditing(null);
      setValues({ ...EMPTY, campusId: firstCampusId });
    }
    setFormOpen(true);
  };

  const handleQuickCreateCampus = async () => {
    let targetSchoolId = schoolId || admin?.schoolId || admin?.school?.id;
    if (!targetSchoolId) {
      const res = await schoolApi.getSchools();
      if (res?.success && res.data?.length) {
        targetSchoolId = res.data[0].id;
        setSchoolId(targetSchoolId);
      }
    }
    if (!targetSchoolId) {
      toast.error("No school linked to your account. Please create your school first.");
      return;
    }
    setCreatingCampus(true);
    const res = await schoolApi.createCampus(targetSchoolId, { name: "Main Campus" });
    setCreatingCampus(false);
    if (!res.success) {
      toast.error(res.message || "Could not create campus");
      return;
    }
    toast.success("Main Campus created successfully");
    const createdId = res.data?.id;
    void refetchCampuses();
    if (createdId) setValues((v) => ({ ...v, campusId: createdId }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const effectiveCampusId = values.campusId || (campuses ?? [])[0]?.id || "";
    if (!values.name.trim()) {
      toast.error("Full name is required");
      return;
    }
    if (!effectiveCampusId) {
      toast.error("Please create a campus first before adding a principal");
      return;
    }
    setBusy(true);
    const payload = {
      name: values.name,
      email: values.email,
      phone: values.phone,
      campusId: effectiveCampusId,
      department: values.department,
      designation: values.designation,
    };
    if (values.password) payload.password = values.password;
    const res = editing
      ? await principalApi.updatePrincipal(editing.id, payload)
      : await principalApi.createPrincipal(payload);
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not save principal");
      return;
    }
    toast.success(res.message, {
      description: res.data?.tempPassword
        ? `Temporary password: ${res.data.tempPassword}`
        : undefined,
    });
    setFormOpen(false);
    void refetch();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await principalApi.deletePrincipal(deleting.id);
    if (!res.success) {
      toast.error(res.message || "Could not delete principal");
      return;
    }
    toast.success(res.message, { description: deleting.name });
    setDeleting(null);
    void refetch();
  };

  const toggleStatus = async (row) => {
    const next = row.status === "active" ? "inactive" : "active";
    const res = await principalApi.setStatus(row.id, next);
    if (!res.success) {
      toast.error(res.message || "Could not update status");
      return;
    }
    toast.success(res.message);
    void refetch();
  };

  const [customPasswordInput, setCustomPasswordInput] = useState("");
  const [showPrincipalPassword, setShowPrincipalPassword] = useState(false);

  const doResetPassword = async () => {
    if (!resetTarget) return;
    setBusy(true);
    const res = await principalApi.resetPassword(resetTarget.id, customPasswordInput ? { password: customPasswordInput } : {});
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not reset password");
      setResetTarget(null);
      return;
    }
    setTempPassword(res.data?.tempPassword || customPasswordInput || "Password updated");
    setResetTarget(null);
    setCustomPasswordInput("");
  };

  const openCards = async (ids) => {
    const results = await Promise.all(ids.map((id) => idCardApi.getPrincipalCard(id)));
    const views = results.filter((r) => r.success && r.data).map((r) => toCardView(r.data, schoolContext));
    if (!views.length) {
      toast.error("Could not load ID cards from the backend");
      return;
    }
    setCards(views);
  };

  const columns = useMemo(
    () => [
      {
        key: "name",
        header: "Principal",
        sortable: true,
        cell: (row) => (
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-muted-foreground">
              {row.grNumber || "—"} · {row.designation}
            </p>
          </div>
        ),
      },
      { key: "campusName", header: "Campus", sortable: true },
      {
        key: "phone",
        header: "Contact",
        cell: (row) => (
          <div className="text-xs">
            <p>{row.phone || "—"}</p>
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
        className: "w-56 text-right",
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
              aria-label="Reset password"
              onClick={() => setResetTarget(row)}
            >
              <KeyRound className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle status"
              onClick={() => void toggleStatus(row)}
            >
              <ShieldCheck className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit principal"
              onClick={() => openForm(row)}
            >
              <Pencil className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Delete principal"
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
        title="Manage Principals"
        subtitle="Campus heads — one principal per campus."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus className="size-4" /> Add principal
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search by name or GR number…"
        emptyTitle="No principals found"
        emptyDescription="Add a principal and assign them to a campus."
      />

      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={editing ? "Edit principal" : "Add principal"}
        description="Assign the principal to exactly one campus."
        footer={
          <Button disabled={busy} onClick={(e) => void submit(e)}>
            {busy ? "Saving..." : editing ? "Save changes" : "Add principal"}
          </Button>
        }
      >
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Full name</Label>
              <Input
                value={values.name}
                onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={values.email}
                onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Login Password</Label>
              <div className="relative">
                <Input
                  type={showPrincipalPassword ? "text" : "password"}
                  placeholder={editing ? "Leave blank to keep current" : "e.g. 123456 (or blank for auto)"}
                  value={values.password}
                  onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPrincipalPassword(!showPrincipalPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPrincipalPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input
                type="tel"
                inputMode="numeric"
                placeholder="03001234567"
                value={values.phone}
                onChange={(e) => setValues((v) => ({ ...v, phone: e.target.value.replace(/[^0-9+\s-]/g, "") }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Campus</Label>
              {(campuses ?? []).length > 0 ? (
                <Select
                  value={values.campusId}
                  onValueChange={(v) => setValues((s) => ({ ...s, campusId: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select campus" />
                  </SelectTrigger>
                  <SelectContent>
                    {(campuses ?? []).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} · Campus {c.campusNo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="rounded-lg border border-dashed border-primary/40 bg-primary-soft/30 p-3 text-xs">
                  <p className="mb-2 font-medium text-foreground">
                    No campus found for your school yet.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    disabled={creatingCampus}
                    onClick={() => void handleQuickCreateCampus()}
                  >
                    <Plus className="size-3.5" />
                    {creatingCampus ? "Creating Main Campus..." : "Create Main Campus"}
                  </Button>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label>Department (optional)</Label>
              <Input
                value={values.department}
                onChange={(e) => setValues((v) => ({ ...v, department: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Designation</Label>
              <Input
                value={values.designation}
                onChange={(e) => setValues((v) => ({ ...v, designation: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>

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
          <Label htmlFor="custom-p-pw">New Password (Optional)</Label>
          <Input
            id="custom-p-pw"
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
        title="Temporary password issued"
        description="Share this with the principal — they must change it on first login."
        footer={<Button onClick={() => setTempPassword("")}>Done</Button>}
      >
        <div className="rounded-lg border border-border bg-muted/40 p-4 text-center">
          <p className="font-mono text-lg font-semibold">{tempPassword}</p>
        </div>
      </Modal>

      <IdCardDialog
        open={!!cards}
        onOpenChange={(open) => !open && setCards(null)}
        title="Principal ID cards"
        cards={cards ?? []}
      />

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Remove ${deleting?.name}?`}
        description="This soft-deletes the principal record in the backend."
        onConfirm={handleDelete}
      />
    </div>
  );
}
