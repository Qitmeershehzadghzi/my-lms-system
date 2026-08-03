/**
 * Class API — class listings and teacher/student associations.
 */
import { apiFetch } from "./apiClient";

export async function listClasses() {
  return apiFetch("/classes");
}

export async function getClass(id) {
  return apiFetch(`/classes/${id}`);
}

export async function classesForTeacher(teacherId) {
  return apiFetch(`/classes/for-teacher/${teacherId}`);
}

export async function teacherFor(classId) {
  return apiFetch(`/classes/${classId}/teacher`);
}

export async function createClass(data) {
  return apiFetch("/classes", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateClass(id, data) {
  return apiFetch(`/classes/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteClass(id) {
  return apiFetch(`/classes/${id}`, {
    method: "DELETE",
  });
}
