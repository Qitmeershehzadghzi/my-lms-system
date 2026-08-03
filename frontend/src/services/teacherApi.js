/**
 * Teacher API — teacher profiles and lookups.
 * Mock data today; endpoints will live under `${API_BASE_URL}/teachers`.
 */
import { apiPath, ok } from "./apiClient";
import { teachers } from "@/utils/mockData";

const TEACHERS_BASE = apiPath("/teachers");

export async function listTeachers() {
  return ok(teachers);
}

export async function getTeacher(id) {
  return ok(teachers.find((t) => t.id === id) ?? null);
}

/** Teachers who teach the given class (derived from the timetable). */
export async function teachersForClass(classId) {
  return ok(teachers.filter((t) => t.classIds.includes(classId)));
}
