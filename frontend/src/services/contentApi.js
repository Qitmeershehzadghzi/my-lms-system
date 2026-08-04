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

export async function upload(data) {
  const fd = new FormData();
  if (data.file) fd.append("file", data.file);
  if (data.title) fd.append("title", data.title);
  if (data.type) fd.append("type", data.type);
  if (data.classId) fd.append("classId", data.classId);

  return apiFetch("/content", {
    method: "POST",
    body: fd,
  });
}

export async function deleteContent(id) {
  return apiFetch(`/content/${id}`, {
    method: "DELETE",
  });
}
