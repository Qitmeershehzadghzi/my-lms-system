import { useEffect, useState } from "react";
import { Send, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import {
  threadsForParent,
  messagesForThread,
  sendMessage,
  markThreadRead,
} from "@/services/messageApi";
import { initials, formatDate } from "@/utils/formatters";

/** Parent ↔ teacher messaging — thread list on the left, conversation on the right. */
export default function MessagesTeacher() {
  const { user } = useAuth();
  const { data: threads, loading, refetch } = useFetch(() => threadsForParent(user.id), [user?.id]);
  const [activeId, setActiveId] = useState(null);
  const [conversation, setConversation] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const active = (threads ?? []).find((t) => t.threadId === activeId) ?? null;

  const openThread = async (threadId) => {
    setActiveId(threadId);
    const res = await messagesForThread(threadId);
    setConversation(res.data ?? []);
    await markThreadRead(threadId);
    refetch();
  };

  useEffect(() => {
    if (!activeId && (threads ?? []).length > 0) openThread(threads[0].threadId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threads]);

  const send = async () => {
    if (!draft.trim() || !active) return;
    setBusy(true);
    const res = await sendMessage({
      threadId: active.threadId,
      parentId: user.id,
      teacherId: active.teacherId,
      studentId: active.studentId,
      sender: "parent",
      from: user.name,
      to: active.teacherName,
      body: draft.trim(),
    });
    setBusy(false);
    if (res.success) {
      setDraft("");
      const updated = await messagesForThread(active.threadId);
      setConversation(updated.data ?? []);
      refetch();
    } else {
      toast.error("Could not send message");
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6">
      <PageHeader title="Messages" subtitle="Chat with your child's teachers." />

      {(threads ?? []).length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Message threads with teachers will appear here."
          icon={<MessageSquare className="h-8 w-8" />}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Thread list */}
          <Card className="p-0 overflow-hidden lg:max-h-[70vh] lg:overflow-y-auto">
            {(threads ?? []).map((t) => (
              <button
                key={t.threadId}
                onClick={() => openThread(t.threadId)}
                className={`flex w-full items-center gap-3 border-b border-border p-4 text-left transition-colors last:border-0 ${
                  activeId === t.threadId ? "bg-primary/5" : "hover:bg-muted"
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full gradient-primary text-sm font-semibold text-primary-foreground">
                  {initials(t.teacherName)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="truncate text-sm font-medium">{t.teacherName}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {formatDate(t.lastAt)}
                    </span>
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {t.subject} · {t.studentName}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">{t.lastMessage}</div>
                </div>
                {t.unread > 0 && <Badge variant="danger">{t.unread}</Badge>}
              </button>
            ))}
          </Card>

          {/* Conversation */}
          <Card className="flex flex-col lg:col-span-2 lg:max-h-[70vh]">
            {active ? (
              <>
                <div className="border-b border-border pb-3">
                  <div className="font-display text-lg font-semibold">{active.teacherName}</div>
                  <div className="text-xs text-muted-foreground">
                    {active.subject} · regarding {active.studentName}
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto py-4">
                  {conversation.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.sender === "parent" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                          m.sender === "parent"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground"
                        }`}
                      >
                        <div className="mb-0.5 text-[10px] opacity-70">
                          {m.from} · {formatDate(m.sentAt)}
                        </div>
                        {m.body}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 border-t border-border pt-3">
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && send()}
                    placeholder={`Message ${active.teacherName.split(" ")[0]}...`}
                    className="flex-1 rounded-lg border border-input bg-card px-3 py-2 text-sm"
                  />
                  <button
                    onClick={send}
                    disabled={busy || !draft.trim()}
                    className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <EmptyState title="Select a conversation" />
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
