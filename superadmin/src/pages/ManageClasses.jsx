import { useState } from "react";
import { School, Plus, Trash2 } from "lucide-react";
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
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [section, setSection] = useState("A");
  const [room, setRoom] = useState("");
  const [capacity, setCapacity] = useState("40");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(classes?.data) ? classes.data : Array.isArray(classes) ? classes : [];

  const handleCreate = async () => {
    if (!name.trim() || !grade.trim()) {
      toast.error("Name and Grade are required");
      return;
    }
    setBusy(true);
    const res = await classApi.createClass({
      name: name.trim(),
      grade: grade.trim(),
      section: section.trim() || "A",
      room: room.trim(),
      capacity: Number(capacity) || 40,
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not create class");
      return;
    }
    toast.success("Class created successfully");
    setName("");
    setGrade("");
    setSection("A");
    setRoom("");
    setCapacity("40");
    setModalOpen(false);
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
    { key: "room", header: "Room", cell: (row) => row.room || "N/A" },
    { key: "capacity", header: "Capacity", cell: (row) => row.capacity },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => (
        <Button variant="ghost" size="icon" onClick={() => void handleDelete(row.id)}>
          <Trash2 className="size-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Manage Classes"
        subtitle="Sections, grades, and class rosters."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Add Class
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search classes by name or grade..."
        emptyTitle="No classes found"
        emptyDescription="Create your first class to assign teachers and admit students."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add Class"
        description="Create a new class section in your campus."
        footer={
          <Button
            disabled={!name.trim() || !grade.trim() || busy}
            onClick={() => void handleCreate()}
          >
            {busy ? "Creating..." : "Create Class"}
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
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. Room 102"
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
