import { useState } from "react";
import { Plus, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { contentApi } from "@/services/contentApi";

export function ManageContent() {
  const { data: contentData, loading, refetch } = useFetch(() => contentApi.getContent(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [targetRole, setTargetRole] = useState("all");
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(contentData?.data)
    ? contentData.data
    : Array.isArray(contentData)
      ? contentData
      : [];

  const handleCreate = async () => {
    if (!title.trim() || !fileUrl.trim()) {
      toast.error("Title and File URL are required");
      return;
    }
    setBusy(true);
    const res = await contentApi.uploadContent({
      title: title.trim(),
      description: description.trim(),
      fileUrl: fileUrl.trim(),
      targetRole,
      subject: subject.trim(),
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not upload content");
      return;
    }
    toast.success("Content uploaded successfully");
    setTitle("");
    setDescription("");
    setFileUrl("");
    setSubject("");
    setModalOpen(false);
    void refetch();
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure?")) return;
    const res = await contentApi.deleteContent(id);
    if (res.success) {
      toast.success("Content deleted");
      void refetch();
    } else {
      toast.error(res.message || "Could not delete content");
    }
  };

  const columns = [
    {
      key: "title",
      header: "Title",
      sortable: true,
      cell: (r) => (
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-primary" />
          <div>
            <p className="font-semibold text-foreground">{r.title}</p>
            <p className="text-xs text-muted-foreground">{r.description || "No description"}</p>
          </div>
        </div>
      ),
    },
    { key: "subject", header: "Subject", cell: (r) => r.subject || "General" },
    {
      key: "targetRole",
      header: "Audience",
      cell: (r) => <Badge variant="outline">{r.targetRole}</Badge>,
    },
    {
      key: "link",
      header: "File Link",
      cell: (r) => (
        <a
          href={r.fileUrl}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-primary underline"
        >
          Open File
        </a>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (r) => (
        <Button variant="ghost" size="icon" onClick={() => void handleDelete(r.id)}>
          <Trash2 className="size-4 text-destructive" />
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Class Content & Materials"
        subtitle="Upload learning resources, study guides, and digital books."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Upload Material
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search materials..."
        emptyTitle="No materials uploaded"
        emptyDescription="Upload study resources for teachers and students."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Upload Content Material"
        description="Share files and learning resources."
        footer={
          <Button
            disabled={!title.trim() || !fileUrl.trim() || busy}
            onClick={() => void handleCreate()}
          >
            {busy ? "Uploading..." : "Upload Material"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Physics Chapter 1 Notes"
            />
          </div>
          <div className="space-y-2">
            <Label>File URL (Cloudinary / PDF / Docs) *</Label>
            <Input
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://res.cloudinary.com/..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Target Audience</Label>
              <select
                className="field field-select h-10"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              >
                <option value="all">All Users</option>
                <option value="students">Students Only</option>
                <option value="teachers">Teachers Only</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Physics"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
