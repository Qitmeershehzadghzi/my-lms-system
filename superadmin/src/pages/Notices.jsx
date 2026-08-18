import { useState } from "react";
import { Megaphone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable } from "@/components/common/DataTable";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useFetch } from "@/hooks/useFetch";
import { noticeApi } from "@/services/noticeApi";

export function Notices() {
  const { data: noticesData, loading, refetch } = useFetch(() => noticeApi.getNotices(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [targetAudience, setTargetAudience] = useState("all");
  const [priority, setPriority] = useState("medium");
  const [busy, setBusy] = useState(false);

  const rows = Array.isArray(noticesData?.data)
    ? noticesData.data
    : Array.isArray(noticesData)
      ? noticesData
      : [];

  const handleCreate = async () => {
    if (!title.trim() || !content.trim()) {
      toast.error("Title and Content are required");
      return;
    }
    setBusy(true);
    const res = await noticeApi.createNotice({
      title: title.trim(),
      content: content.trim(),
      targetAudience,
      priority,
    });
    setBusy(false);
    if (!res.success) {
      toast.error(res.message || "Could not publish notice");
      return;
    }
    toast.success("Notice published");
    setTitle("");
    setContent("");
    setModalOpen(false);
    void refetch();
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure?")) return;
    const res = await noticeApi.deleteNotice(id);
    if (res.success) {
      toast.success("Notice deleted");
      void refetch();
    } else {
      toast.error(res.message || "Could not delete notice");
    }
  };

  const columns = [
    {
      key: "title",
      header: "Notice Title",
      sortable: true,
      cell: (r) => (
        <div className="flex items-center gap-2">
          <Megaphone className="size-4 text-primary" />
          <div>
            <p className="font-semibold text-foreground">{r.title}</p>
            <p className="text-xs text-muted-foreground line-clamp-1">{r.content}</p>
          </div>
        </div>
      ),
    },
    {
      key: "targetAudience",
      header: "Audience",
      cell: (r) => <Badge variant="outline">{r.targetAudience?.toUpperCase()}</Badge>,
    },
    {
      key: "priority",
      header: "Priority",
      cell: (r) => {
        const v =
          r.priority === "high" ? "destructive" : r.priority === "medium" ? "secondary" : "default";
        return <Badge variant={v}>{r.priority?.toUpperCase()}</Badge>;
      },
    },
    { key: "date", header: "Date Published", cell: (r) => new Date(r.date).toLocaleDateString() },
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
        title="Notice Board"
        subtitle="Publish campus announcements for students, teachers, and parents."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="size-4 mr-2" /> Publish Notice
          </Button>
        }
      />

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        rowKey={(r) => r.id}
        searchPlaceholder="Search announcements..."
        emptyTitle="No notices published"
        emptyDescription="Publish announcements to broadcast messages across your school."
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Publish Announcement"
        description="Broadcast a new notice to selected audiences."
        footer={
          <Button
            disabled={!title.trim() || !content.trim() || busy}
            onClick={() => void handleCreate()}
          >
            {busy ? "Publishing..." : "Publish Notice"}
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Notice Title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Annual Sports Day Announcement"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Target Audience</Label>
              <select
                className="field field-select h-10"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
              >
                <option value="all">Everyone (All)</option>
                <option value="students">Students Only</option>
                <option value="teachers">Teachers Only</option>
                <option value="parents">Parents Only</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Priority</Label>
              <select
                className="field field-select h-10"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High (Urgent)</option>
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Notice Content *</Label>
            <textarea
              className="w-full h-24 p-3 border rounded-md text-sm"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the full announcement text here..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
