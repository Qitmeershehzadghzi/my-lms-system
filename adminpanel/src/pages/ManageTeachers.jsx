/** ManageTeachers — staff directory with CRUD and backend-generated QR ID cards. */
import { useMemo, useState } from "react";
import {
  Download,
  FileSpreadsheet,
  IdCard as IdCardIcon,
  KeyRound,
  Pencil,
  Plus,
  Printer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { StatusBadge } from "@/components/common/StatusBadge";
import { IdCardDialog } from "@/components/common/IdCardDialog";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { BulkImportDialog } from "@/components/common/BulkImportDialog";
import { TeacherFormDialog } from "@/components/teachers/TeacherFormDialog";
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
import { useAuth } from "@/hooks/useAuth";
import { teacherApi } from "@/services/teacherApi";
import { idCardApi } from "@/services/idCardApi";
import { schoolApi } from "@/services/schoolApi";
import { downloadCsv } from "@/utils/formatters";

/** Maps a backend publicUser teacher row into the display shape the UI uses. */
function toRow(t) {
  return {
    ...t,
    className: "—",
    classNames: [], // class names module pending on backend
    status: t.isActive ? "active" : "inactive",
  };
}

/** Maps backend ID-card JSON into the IdCardDialog display shape. */
function toCardView(card, defaultSchool) {
  return {
    id: card.cardId,
    name: card.name,
    subtitle: card.subject || card.designation || "",
    meta: `${card.grNumber ?? ""} · ${card.campus?.name ?? ""}`.replace(/^ · | · $/, ""),
    role: "Teacher",
    qr: card.qrCode ?? "",
    schoolName: card.school?.name || defaultSchool?.name || defaultSchool?.schoolName || "",
    schoolCode: card.school?.code || defaultSchool?.code || "",
    schoolTagline: card.school?.tagline || defaultSchool?.tagline || "",
  };
}

export function ManageTeachers() {
  const { admin, activeSchool } = useAuth();
  const schoolContext = activeSchool || admin?.school;
  const [status, setStatus] = useState("all");
  const {
    data: teachers,
    loading,
    refetch,
  } = useFetch(() => teacherApi.getTeachers({ status }), [status]);
  const { data: campuses } = useFetch(
    () => schoolApi.getCampuses(admin?.schoolId || "mine"),
    [admin?.schoolId],
  );
  const [formOpen, setFormOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [cards, setCards] = useState(null);
  const [resetTarget, setResetTarget] = useState(null);
  const [tempPassword, setTempPassword] = useState("");

  const rows = (teachers ?? []).map(toRow);

  const openCards = async (ids) => {
    const results = await Promise.all(ids.map((id) => idCardApi.getTeacherCard(id)));
    const views = results.filter((r) => r.success && r.data).map((r) => toCardView(r.data, schoolContext));
    if (!views.length) {
      toast.error("Could not load ID cards from the backend");
      return;
    }
    setCards(views);
  };

  const handleSubmit = async (values) => {
    const payload = {
      name: values.name,
      email: values.email,
      phone: values.phone,
      subject: values.subject,
      employeeNo: values.employeeNo,
      status: values.status,
    };
    if (values.password) payload.password = values.password;
    if (values.classIds?.length) payload.classIds = values.classIds;
    if (values.campusId) payload.campusId = values.campusId;

    const res = editing
      ? await teacherApi.updateTeacher(editing.id, payload)
      : await teacherApi.createTeacher(payload);
    if (!res.success) {
      toast.error(res.message || "Could not save teacher");
      return;
    }
    toast.success(res.message);
    setFormOpen(false);
    setEditing(null);
    void refetch();
  };

  const [customPasswordInput, setCustomPasswordInput] = useState("");

  const doResetPassword = async () => {
    if (!resetTarget) return;
    const res = await teacherApi.resetPassword(resetTarget.id, customPasswordInput ? { password: customPasswordInput } : {});
    if (!res.success) {
      toast.error(res.message || "Could not reset password");
      setResetTarget(null);
      return;
    }
    setTempPassword(res.data?.tempPassword || customPasswordInput || "Password updated");
    setResetTarget(null);
    setCustomPasswordInput("");
  };

  const handleDelete = async () => {
    if (!deleting) return;
    const res = await teacherApi.deleteTeacher(deleting.id);
    if (!res.success) {
      toast.error(res.message || "Could not delete teacher");
      return;
    }
    toast.success(res.message, { description: deleting.name });
    setDeleting(null);
    void refetch();
  };

  const exportList = () => {
    downloadCsv(
      "teachers.csv",
      rows.map((t) => ({
        employeeNo: t.employeeNo,
        name: t.name,
        subject: t.subject,
        phone: t.phone,
        email: t.email,
        status: t.status,
      })),
    );
    toast.success("Teacher list exported");
  };

  const columns = useMemo(
    () => [
      {
        key: "name",
        header: "Teacher",
        sortable: true,
        cell: (row) => (
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-muted-foreground">{row.employeeNo || "—"}</p>
          </div>
        ),
      },
      { key: "subject", header: "Subject", sortable: true },
      {
        key: "classNames",
        header: "Classes",
        value: () => "—",
        cell: () => <span className="text-xs text-muted-foreground">Classes module pending</span>,
      },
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
        className: "w-36 text-right",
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
        subtitle="Teaching staff, subject specialisation and backend ID cards."
        actions={
          <>
            <Button variant="outline" onClick={exportList}>
              <Download className="size-4" /> Export list
            </Button>
            <Button
              variant="outline"
              onClick={() => void openCards(rows.map((r) => r.id))}
              disabled={!rows.length}
            >
              <Printer className="size-4" /> Print ID cards
            </Button>
            <Button
              variant="outline"
              className="gap-2 border-primary/40 text-primary hover:bg-primary/5"
              onClick={() => setBulkOpen(true)}
            >
              <FileSpreadsheet className="size-4" /> Bulk Import (Excel)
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
        campuses={campuses ?? []}
        onSubmit={handleSubmit}
      />

      <BulkImportDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        type="teacher"
        campuses={campuses ?? []}
        defaultCampusId={admin?.campusId || activeSchool?.campusId}
        onImportSuccess={async (payload) => {
          const res = await teacherApi.bulkImport(payload);
          if (res.success) {
            void refetch();
          }
          return res;
        }}
        onPrintCards={openCards}
      />

      <IdCardDialog
        open={!!cards}
        onOpenChange={(open) => !open && setCards(null)}
        title="Teacher ID cards"
        cards={cards ?? []}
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
          <Label htmlFor="custom-t-pw">New Password (Optional)</Label>
          <Input
            id="custom-t-pw"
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
        description="Share this with the teacher — they must change it on first login."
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
        description="This soft-deletes the teacher record in the backend."
        onConfirm={handleDelete}
      />
    </div>
  );
}
