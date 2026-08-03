/**
 * Notice API — school-wide and class-level announcements.
 */
import { apiFetch } from "./apiClient";

/** All notices, newest first (pinned on top). */
export async function all() {
  return apiFetch("/notices");
}

/** Notices visible to a class: school-wide + class-specific. */
export async function forClass(classId) {
  return apiFetch(`/notices/for-class/${classId}`);
}

/** Post a new notice (school-wide or to a specific class). */
export async function post(notice) {
  return apiFetch("/notices", {
    method: "POST",
    body: JSON.stringify(notice),
  });
}

export async function update(id, notice) {
  return apiFetch(`/notices/${id}`, {
    method: "PUT",
    body: JSON.stringify(notice),
  });
}

export async function deleteNotice(id) {
  return apiFetch(`/notices/${id}`, {
    method: "DELETE",
  });
}
