/**
 * Lesson Plan API — simple weekly lesson plans per teacher.
 * Mock data today; endpoints will live under `${API_BASE_URL}/lesson-plans`.
 */
import { apiPath, ok } from "./apiClient";
import { lessonPlans, classes } from "@/utils/mockData";

const PLANS_BASE = apiPath("/lesson-plans");

const enrich = (p) => ({
  ...p,
  className: classes.find((c) => c.id === p.classId)?.name ?? "",
});

export async function forTeacher(teacherId) {
  return ok(
    lessonPlans
      .filter((p) => p.teacherId === teacherId)
      .sort((a, b) => b.weekOf.localeCompare(a.weekOf))
      .map(enrich),
  );
}

export async function create(plan) {
  const created = {
    id: `lp${lessonPlans.length + 1}`,
    createdAt: new Date().toISOString().slice(0, 10),
    ...plan,
  };
  lessonPlans.unshift(created);
  return ok(enrich(created), "Lesson plan created");
}
