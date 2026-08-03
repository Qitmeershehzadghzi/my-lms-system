/**
 * Content API — uploaded materials per class.
 */
import { apiFetch } from "./apiClient";

export async function forClass(classId) {
  return apiFetch(`/content/for-class/${classId}`);
}

export async function forTeacher(teacherId) {
  return apiFetch(`/content/for-teacher/${teacherId}`);
}

export async function upload(file) {
  return apiFetch("/content", {
    method: "POST",
    body: JSON.stringify(file),
  });
}

export async function deleteContent(id) {
  return apiFetch(`/content/${id}`, {
    method: "DELETE",
  });
}
