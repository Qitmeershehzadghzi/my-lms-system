import { useState } from "react";
import { School, Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { classApi } from "@/services/classApi";

export function ManageClasses() {
  const { data: classes, loading, refetch } = useFetch(() => classApi.getClasses(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [section, setSection] = useState("A");
  const [room, setRoom] = useState("");
  const [capacity, setCapacity] = useState("40");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(classes?.data) ? classes.data : Array.isArray(classes) ? classes : [];

  const openCreateModal = () => {
    setEditing(null);
    setName("");
    setGrade("");
    setSection("A");
    setRoom("");
    setCapacity("40");
    setModalOpen(true);
  };

  const openEditModal = (row) => {
    setEditing(row);
    setName(row.name || "");
    setGrade(row.grade || "");
    setSection(row.section || "A");
    setRoom(row.room || "");
    setCapacity(row.capacity?.toString() || "40");
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !grade.trim()) {
      toast.error("Name and Grade are required");
      return;
    }
    setBusy(true);
    const payload = {
      name: name.trim(),
      grade: grade.trim(),
      section: section.trim() || "A",
      room: room.trim(),
      capacity: Number(capacity) || 40,
    };

    const res = editing
      ? await classApi.updateClass(editing.id || editing._id, payload)
      : await classApi.createClass(payload);

    setBusy(false);
    if (!res.success) {
      toast.error(res.message || (editing ? "Could not update class" : "Could not create class"));
      return;
    }
    toast.success(editing ? "Class updated successfully" : "Class created successfully");
    setModalOpen(false);
    setEditing(null);
    void refetch();
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this class?")) return;
    const res = await classApi.deleteClass(id);
    if (res.success) {
      toast.success("Class deleted");
      void refetch();
    } else {
      toast.error(res.message || "Could not delete class");
    }
  };

  const columns = [
    {
      key: "name",
      header: "Class Name",
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <School className="size-4 text-primary" />
          <span className="font-semibold text-foreground">{row.name}</span>
        </div>
      ),
    },
    { key: "grade", header: "Grade", cell: (row) => row.grade },
    {
      key: "section",
      header: "Section",
      cell: (row) => <Badge variant="outline">{row.section}</Badge>,
    },
    { key: "room", header: "Room No.", cell: (row) => row.room || "N/A" },
    { key: "capacity", header: "Capacity", cell: (row) => row.capacity },
    {
      key: "actions",
      header: "Actions",
      className: "w-24 text-right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Edit class"
            onClick={() => openEditModal(row)}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete class"
            className="text-destructive"
            onClick={() => void handleDelete(row.id || row._id)}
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
        subtitle="Sections, grades, and class rosters."
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="size-4 mr-2" /> Add Class
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id || r._id}
        searchPlaceholder="Search classes by name or grade..."
        emptyTitle="No classes found"
        emptyDescription="Create your first class to assign teachers and admit students."
      />

      <Modal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditing(null);
        }}
        title={editing ? `Edit Class — ${editing.name}` : "Add Class"}
        description={editing ? "Update class details and section information." : "Create a new class section in your campus."}
        footer={
          <Button
            disabled={!name.trim() || !grade.trim() || busy}
            onClick={() => void handleSave()}
          >
            {busy ? "Saving..." : editing ? "Save Changes" : "Create Class"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Class Name *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Grade 9 Science"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Grade Level *</Label>
              <Input
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                placeholder="e.g. 9"
              />
            </div>
            <div className="space-y-2">
              <Label>Section</Label>
              <Input
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="e.g. A"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Room No.</Label>
              <Input
                type="number"
                inputMode="numeric"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. 102"
              />
            </div>
            <div className="space-y-2">
              <Label>Student Capacity</Label>
              <Input
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="40"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
