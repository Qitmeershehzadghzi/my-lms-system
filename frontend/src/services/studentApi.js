/**
 * Student API — student profile and roster lookups.
 * Mock data today; endpoints will live under `${API_BASE_URL}/students`.
 */
import { apiPath, ok } from "./apiClient";

const STUDENTS_BASE = apiPath("/students");
import { students } from "@/utils/mockData";

export async function listStudents() {
  return ok(students);
}

export async function getStudent(id) {
  return ok(students.find((s) => s.id === id) ?? null);
}

export async function studentsInClass(classId) {
  return ok(students.filter((s) => s.classId === classId));
}
