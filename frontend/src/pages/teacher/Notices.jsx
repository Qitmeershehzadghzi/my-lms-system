import { useState } from "react";
import { Megaphone, Plus } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { Modal } from "@/components/common/Modal";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { classesForTeacher } from "@/services/classApi";
import { all, post } from "@/services/noticeApi";
import { NOTICE_CATEGORIES } from "@/utils/constants";
import { formatDate } from "@/utils/formatters";

const CATEGORY_VARIANT = { general: "default", exam: "warning", fee: "teal", event: "success" };

/** Teacher notices — school feed plus posting new notices to a class or the school. */
export default function Notices() {
  const { user } = useAuth();
  const { data: notices, loading, refetch } = useFetch(() => all(), []);
  const { data: classes } = useFetch(() => classesForTeacher(user.id), [user?.id]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    body: "",
    category: "general",
    audience: "school",
    classId: "",
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.body) return toast.error("Title and message are required");
    setBusy(true);
    const res = await post({
      ...form,
      classId: form.audience === "class" ? form.classId : null,
      postedBy: user.name,
    });
    setBusy(false);
    if (res.success) {
      toast.success(res.message ?? "Notice published");
      setOpen(false);
      setForm({ title: "", body: "", category: "general", audience: "school", classId: "" });
      refetch();
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notices"
        subtitle="Post announcements to your class or the whole school."
        actions={
          <button
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" /> Post notice
          </button>
        }
      />

      {(notices ?? []).length === 0 ? (
        <EmptyState title="No notices" icon={<Megaphone className="h-8 w-8" />} />
      ) : (
        <div className="space-y-4">
          {(notices ?? []).map((n) => (
            <Card key={n.id}>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={CATEGORY_VARIANT[n.category] ?? "default"}>
                  {NOTICE_CATEGORIES[n.category]?.label ?? n.category}
                </Badge>
                {n.audience === "class" ? (
                  <Badge variant="muted">Class only</Badge>
                ) : (
                  <Badge variant="teal">School-wide</Badge>
                )}
              </div>
              <h3 className="mt-2 font-display text-lg font-semibold">{n.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
              <div className="mt-3 text-xs text-muted-foreground">
                {n.postedBy} · {formatDate(n.postedAt)}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Post modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Post a notice"
        description="Choose an audience for this announcement."
      >
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm">
            <div className="mb-1 font-medium">Title</div>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
              placeholder="e.g. Quiz on Friday"
            />
          </label>
          <label className="block text-sm">
            <div className="mb-1 font-medium">Message</div>
            <textarea
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              rows={3}
              className="w-full rounded-lg border border-input bg-card px-3 py-2"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">
              <div className="mb-1 font-medium">Category</div>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-3 py-2"
              >
                {Object.entries(NOTICE_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <div className="mb-1 font-medium">Audience</div>
              <select
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-3 py-2"
              >
                <option value="school">Whole school</option>
                <option value="class">Specific class</option>
              </select>
            </label>
          </div>
          {form.audience === "class" && (
            <label className="block text-sm">
              <div className="mb-1 font-medium">Class</div>
              <select
                value={form.classId}
                onChange={(e) => setForm({ ...form, classId: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-3 py-2"
              >
                <option value="">Select a class</option>
                {(classes ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-input bg-card px-4 py-2 text-sm hover:bg-muted"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {busy ? "Publishing..." : "Publish"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
