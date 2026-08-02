/**
 * Message API — thread-style parent ↔ teacher messaging (mock).
 * Endpoints will live under `${API_BASE_URL}/messages`.
 */
import { apiPath, ok } from "./apiClient";
import { messages, teachers, students } from "@/utils/mockData";

const MESSAGES_BASE = apiPath("/messages");

/** Thread summary list for a parent (one entry per teacher/child pair). */
export async function threadsForParent(parentId) {
  const mine = messages.filter((m) => m.parentId === parentId);
  const threads = new Map();
  mine.forEach((m) => {
    const key = m.threadId;
    if (!threads.has(key)) {
      threads.set(key, {
        threadId: key,
        teacherId: m.teacherId,
        teacherName: teachers.find((t) => t.id === m.teacherId)?.name ?? "",
        subject: teachers.find((t) => t.id === m.teacherId)?.subject ?? "",
        studentId: m.studentId,
        studentName: students.find((s) => s.id === m.studentId)?.name ?? "",
        unread: 0,
        lastMessage: m.body,
        lastAt: m.sentAt,
      });
    }
    const t = threads.get(key);
    if (m.sender === "teacher" && !m.read) t.unread += 1;
    if (m.sentAt >= t.lastAt) {
      t.lastMessage = m.body;
      t.lastAt = m.sentAt;
    }
  });
  return ok([...threads.values()].sort((a, b) => b.lastAt.localeCompare(a.lastAt)));
}

/** Full message history for one thread (oldest first). */
export async function messagesForThread(threadId) {
  return ok(
    messages
      .filter((m) => m.threadId === threadId)
      .sort((a, b) => a.sentAt.localeCompare(b.sentAt)),
  );
}

/** Send a message on an existing thread. */
export async function sendMessage({
  threadId,
  parentId,
  teacherId,
  studentId,
  sender,
  from,
  to,
  body,
}) {
  const created = {
    id: `m${messages.length + 1}`,
    threadId,
    parentId,
    teacherId,
    studentId,
    sender,
    from,
    to,
    body,
    sentAt: new Date().toISOString().slice(0, 10),
    read: false,
  };
  messages.push(created);
  return ok(created, "Message sent");
}

/** Mark all messages in a thread as read (on open). */
export async function markThreadRead(threadId) {
  messages.forEach((m) => {
    if (m.threadId === threadId) m.read = true;
  });
  return ok(null, "Thread read");
}
