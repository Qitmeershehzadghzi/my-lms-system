import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MessageSquare, Send, Search, Plus, ArrowLeft, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/common/Card";
import { Loader, EmptyState } from "@/components/common/Loader";
import { Modal } from "@/components/common/Modal";
import { useAuth } from "@/context/AuthContext";
import { useRealtime } from "@/context/RealtimeContext";
import { cn } from "@/lib/utils";
import { initials } from "@/utils/formatters";

export function ChatInbox({
  fetchThreads,
  fetchMessages,
  fetchContacts,
  sendMessage,
  markThreadRead,
}) {
  const { user } = useAuth();
  const { connected, subscribe, clearUnread } = useRealtime();

  const [threads, setThreads] = useState(null); // null = loading
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState(null); // null = not loaded yet
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeOther, setActiveOther] = useState(null); // contact for brand-new threads

  const bottomRef = useRef(null);
  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, []);

  /* ------------------------------ threads ------------------------------ */
  const loadThreads = useCallback(async () => {
    const res = await fetchThreads();
    if (res.success) setThreads(res.data || []);
    else setThreads([]);
  }, [fetchThreads]);

  useEffect(() => {
    loadThreads();
    clearUnread();
  }, [loadThreads, clearUnread]);

  /* --------------------------- conversation ---------------------------- */
  const openThread = useCallback(
    async (threadId) => {
      setActiveId(threadId);
      setMessages(null);
      const [hist, read] = await Promise.all([fetchMessages(threadId), markThreadRead(threadId)]);
      if (hist.success) setMessages(hist.data || []);
      else setMessages([]);
      if (read.success) {
        setThreads((prev) =>
          (prev || []).map((t) => (t.threadId === threadId ? { ...t, unreadCount: 0 } : t)),
        );
      }
      scrollToBottom();
    },
    [fetchMessages, markThreadRead, scrollToBottom],
  );

  /* ------------------------------ sending ------------------------------ */
  const handleSend = useCallback(async () => {
    const body = text.trim();
    if (!body || !activeId || sending) return;

    setSending(true);
    const res = await sendMessage({
      receiverId: activeId,
      body,
      subject: "",
      campusId: user?.campusId || undefined,
    });
    setSending(false);
    if (!res.success) {
      toast.error(res.message || "Could not send message");
      return;
    }
    setText("");
    setMessages((prev) => [...(prev || []), res.data]);
    // Move the thread to the top of the list with the fresh preview.
    setThreads((prev) => {
      const rest = (prev || []).filter((t) => t.threadId !== activeId);
      return [
        {
          threadId: activeId,
          other: res.data?.receiverId || {},
          lastMessage: res.data,
          unreadCount: 0,
        },
        ...rest,
      ];
    });
    scrollToBottom();
  }, [text, activeId, sending, sendMessage, user, scrollToBottom]);

  /* ------------------------------ helpers ------------------------------ */
  const isMine = useCallback(
    (m) => {
      const sid = m.senderId?.id || m.senderId?._id?.toString();
      return sid === user?.id;
    },
    [user?.id],
  );

  /* --------------------------- real-time ------------------------------- */
  useEffect(() => {
    const unsubNew = subscribe("message:new", (msg) => {
      const otherId = msg?.senderId?.id || msg?.senderId?._id?.toString();
      if (!otherId) return;

      if (otherId === activeId) {
        // Part of the open conversation → append + mark read.
        setMessages((prev) => [...(prev || []), msg]);
        void markThreadRead(activeId);
        scrollToBottom();
      } else {
        // Background thread → bump its unread count + move it up.
        setThreads((prev) => {
          const rest = (prev || []).filter((t) => t.threadId !== otherId);
          const existing = (prev || []).find((t) => t.threadId === otherId);
          return [
            {
              threadId: otherId,
              other: msg.senderId || {},
              lastMessage: msg,
              unreadCount: (existing?.unreadCount || 0) + 1,
            },
            ...rest,
          ];
        });
      }
    });

    // Single-message read receipt (markAsRead path).
    const unsubRead = subscribe("message:read", (payload) => {
      const { messageId, threadId } = payload || {};
      if (!threadId || threadId !== activeId || !messageId) return;
      setMessages((prev) =>
        (prev || []).map((m) => (m.id === messageId ? { ...m, read: true } : m)),
      );
    });

    // Thread read receipt: the other party read our messages → green ticks.
    const unsubThreadRead = subscribe("thread:read", (payload) => {
      if (payload?.threadId !== activeId) return;
      setMessages((prev) => (prev || []).map((m) => (isMine(m) ? { ...m, read: true } : m)));
    });

    return () => {
      unsubNew();
      unsubRead();
      unsubThreadRead();
    };
  }, [activeId, markThreadRead, scrollToBottom, subscribe, isMine]);

  /* --------------------------- new conversation ------------------------ */
  const openPicker = useCallback(async () => {
    setPickerOpen(true);
    const res = await fetchContacts();
    if (res.success) setContacts(res.data || []);
    else setContacts([]);
  }, [fetchContacts]);

  const startThread = useCallback((contact) => {
    setPickerOpen(false);
    setSearch("");
    setActiveId(contact.id);
    setActiveOther(contact);
    setMessages([]);
  }, []);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) => c.name?.toLowerCase().includes(q) || c.grNumber?.toLowerCase().includes(q),
    );
  }, [contacts, search]);

  /* ------------------------------ render ------------------------------- */
  const activeThread = (threads || []).find((t) => t.threadId === activeId);
  const otherName = activeThread?.other?.name || activeOther?.name || "New conversation";

  const timeOf = (iso) =>
    iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
      {/* ------------------------- sidebar ------------------------- */}
      <Card className="flex h-[calc(100vh-220px)] min-h-[420px] flex-col p-0">
        <div className="flex items-center justify-between border-b border-border p-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <h1 className="font-display text-lg font-semibold">Messages</h1>
          </div>
          <button
            onClick={openPicker}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" /> New chat
          </button>
        </div>

        <div className="border-b border-border p-3">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              placeholder="Search conversations…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {!threads ? (
            <Loader />
          ) : threads.length === 0 ? (
            <EmptyState
              title="No conversations yet"
              description="Start a new chat to reach your class teacher or a parent."
              icon={<MessageSquare className="h-8 w-8" />}
            />
          ) : (
            <div className="space-y-1">
              {(search.trim()
                ? threads.filter((t) => t.other?.name?.toLowerCase().includes(search.toLowerCase()))
                : threads
              ).map((t) => (
                <button
                  key={t.threadId}
                  onClick={() => openThread(t.threadId)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                    activeId === t.threadId ? "bg-primary/10" : "hover:bg-muted",
                  )}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full gradient-primary text-xs font-semibold text-primary-foreground">
                    {initials(t.other?.name || "?")}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {t.other?.name || "Unknown"}
                      </span>
                      {t.lastMessage?.createdAt && (
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {timeOf(t.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">
                        {t.lastMessage?.body || "No messages yet"}
                      </span>
                      {t.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground">
                          {t.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* ----------------------- conversation ----------------------- */}
      <Card className="flex h-[calc(100vh-220px)] min-h-[420px] flex-col p-0">
        {!activeId ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              title="Select a conversation"
              description="Pick a thread from the list or start a new chat."
              icon={<MessageSquare className="h-8 w-8" />}
            />
          </div>
        ) : (
          <>
            {/* header */}
            <div className="flex items-center gap-3 border-b border-border p-4">
              <button
                onClick={() => setActiveId(null)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:hidden"
                aria-label="Back to threads"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-full gradient-primary text-xs font-semibold text-primary-foreground">
                {initials(otherName)}
              </div>
              <div className="min-w-0">
                <div className="truncate font-medium">{otherName}</div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      connected ? "bg-success" : "bg-muted-foreground/50",
                    )}
                  />
                  {connected ? "Live · real-time enabled" : "Reconnecting…"}
                </div>
              </div>
            </div>

            {/* bubbles */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {!messages ? (
                <Loader />
              ) : messages.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No messages yet — say hello!
                </div>
              ) : (
                messages.map((m, i) => {
                  const mine = isMine(m);
                  const prev = messages[i - 1];
                  const showHeader = !prev || isMine(prev) !== mine;
                  return (
                    <div key={m.id || i}>
                      {showHeader && (
                        <div className="mb-1 text-center text-[11px] text-muted-foreground">
                          {m.createdAt
                            ? new Date(m.createdAt).toLocaleDateString("en-GB", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : ""}
                        </div>
                      )}
                      <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                        <div
                          className={cn(
                            "max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                            mine
                              ? "rounded-br-md bg-primary text-primary-foreground"
                              : "rounded-bl-md border border-border bg-muted/50",
                          )}
                        >
                          {m.subject && m.subject !== "No Subject" && (
                            <div
                              className={cn(
                                "mb-0.5 text-xs font-semibold",
                                mine ? "text-primary-foreground/80" : "text-primary",
                              )}
                            >
                              {m.subject}
                            </div>
                          )}
                          <div className="whitespace-pre-wrap break-words">{m.body}</div>
                          <div
                            className={cn(
                              "mt-1 flex items-center justify-end gap-1 text-[10px]",
                              mine ? "text-primary-foreground/70" : "text-muted-foreground",
                            )}
                          >
                            {timeOf(m.createdAt)}
                            {mine && (
                              <CheckCheck
                                className={cn(
                                  "h-3.5 w-3.5",
                                  m.read ? "text-success" : "opacity-60",
                                )}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* composer */}
            <div className="border-t border-border p-3">
              <div className="flex items-end gap-2">
                <textarea
                  rows={1}
                  className="max-h-32 flex-1 resize-none rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-sm outline-none transition-colors focus:border-primary"
                  placeholder={`Message ${otherName}…`}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />
                <button
                  onClick={handleSend}
                  disabled={!text.trim() || sending}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* ---------------------- contact picker ---------------------- */}
      <Modal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Start a new conversation"
        description="Choose someone from your school to message."
      >
        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            placeholder="Search by name or GR number…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
          {filteredContacts.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No contacts found. Your class teachers / parents will appear here.
            </p>
          ) : (
            filteredContacts.map((c) => (
              <button
                key={c.id}
                onClick={() => startThread(c)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-semibold text-foreground">
                  {initials(c.name || "?")}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{c.name}</div>
                  <div className="truncate text-xs capitalize text-muted-foreground">
                    {c.role}
                    {c.grNumber ? ` · ${c.grNumber}` : ""}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
