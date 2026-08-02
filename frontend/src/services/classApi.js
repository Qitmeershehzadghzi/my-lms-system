/**
 * Class API — class listings and teacher/student associations.
 * Mock data today; endpoints will live under `${API_BASE_URL}/classes`.
 */
import { apiPath, ok } from "./apiClient";

const CLASSES_BASE = apiPath("/classes");
import { classes, teachers } from "@/utils/mockData";

export async function listClasses() {
  return ok(classes);
}

export async function getClass(id) {
  return ok(classes.find((c) => c.id === id) ?? null);
}

export async function classesForTeacher(teacherId) {
  const t = teachers.find((t) => t.id === teacherId);
  const ids = t?.classIds ?? [];
  return ok(classes.filter((c) => ids.includes(c.id)));
}

export async function teacherFor(classId) {
  const c = classes.find((c) => c.id === classId);
  return ok(teachers.find((t) => t.id === c?.teacherId) ?? null);
}
