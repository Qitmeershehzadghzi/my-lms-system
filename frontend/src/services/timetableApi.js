/**
 * Timetable API — weekly class schedules for students and teachers.
 */
import { apiFetch } from "./apiClient";

export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/** Full weekly timetable for a class. */
export async function forClass(classId) {
  return apiFetch(`/timetable/for-class/${classId}`);
}

/** Full weekly timetable for a teacher. */
export async function forTeacher(teacherId) {
  return apiFetch(`/timetable/for-teacher/${teacherId}`);
}

/** Today's schedule for a class (used on dashboards). */
export async function todayForClass(classId) {
  return apiFetch(`/timetable/today/class/${classId}`);
}

/** Today's schedule for a teacher. */
export async function todayForTeacher(teacherId) {
  return apiFetch(`/timetable/today/teacher/${teacherId}`);
}

export async function createEntry(data) {
  return apiFetch("/timetable", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateEntry(id, data) {
  return apiFetch(`/timetable/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteEntry(id) {
  return apiFetch(`/timetable/${id}`, {
    method: "DELETE",
  });
}
