/**
 * Student API — student profile and roster lookups.
 */
import { apiFetch } from "./apiClient";

export async function listStudents() {
  return apiFetch("/students");
}

export async function getStudent(id) {
  return apiFetch(`/students/${id}`);
}

export async function studentsInClass(classId) {
  return apiFetch(`/students/in-class/${classId}`);
}

export async function createStudent(data) {
  return apiFetch("/students", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateStudent(id, data) {
  return apiFetch(`/students/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(id) {
  return apiFetch(`/students/${id}`, {
    method: "DELETE",
  });
}
