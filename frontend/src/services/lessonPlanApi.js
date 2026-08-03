/**
 * Lesson Plan API — simple weekly lesson plans per teacher.
 */
import { apiFetch } from "./apiClient";

export async function forTeacher(teacherId) {
  return apiFetch(`/lesson-plans/for-teacher/${teacherId}`);
}

export async function create(plan) {
  return apiFetch("/lesson-plans", {
    method: "POST",
    body: JSON.stringify(plan),
  });
}
