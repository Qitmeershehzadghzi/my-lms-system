/**
 * Teacher API — teacher profiles and lookups.
 */
import { apiFetch } from "./apiClient";

export async function listTeachers() {
  return apiFetch("/teachers");
}

export async function getTeacher(id) {
  return apiFetch(`/teachers/${id}`);
}

/** Teachers who teach the given class. */
export async function teachersForClass(classId) {
  return apiFetch(`/teachers/for-class/${classId}`);
}

export async function createTeacher(data) {
  return apiFetch("/teachers", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTeacher(id, data) {
  return apiFetch(`/teachers/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTeacher(id) {
  return apiFetch(`/teachers/${id}`, {
    method: "DELETE",
  });
}
