/**
 * Message API — thread-style parent ↔ teacher messaging (real-time via Socket.io).
 */
import { apiFetch } from "./apiClient";

/** Thread summary list for the current user (teacher portal). */
export async function messageThreads() {
  return apiFetch("/messages/threads");
}

/** Thread summary list for a parent (one entry per teacher/child pair). */
export async function threadsForParent(parentId) {
  return apiFetch(`/messages/threads/for-parent/${parentId}`);
}

/** Full message history for one thread (oldest first). */
export async function messagesForThread(threadId) {
  return apiFetch(`/messages/thread/${threadId}`);
}

/** People the current user can start a conversation with. */
export async function messageContacts() {
  return apiFetch("/messages/contacts");
}

/** Send a message on an existing thread (or start a new one). */
export async function sendMessage(payload) {
  return apiFetch("/messages", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Mark all messages in a thread as read (on open). */
export async function markThreadRead(threadId) {
  return apiFetch(`/messages/thread/${threadId}/read`, {
    method: "PUT",
  });
}
