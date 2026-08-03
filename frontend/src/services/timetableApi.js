/**
 * Timetable API — weekly class schedules for students and teachers.
 * Mock data today; endpoints will live under `${API_BASE_URL}/timetable`.
 */
import { apiPath, ok } from "./apiClient";
import { timetable } from "@/utils/mockData";

const TIMETABLE_BASE = apiPath("/timetable");

export const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const byDay = (a, b) => WEEK_DAYS.indexOf(a.day) - WEEK_DAYS.indexOf(b.day);

/** Full weekly timetable for a class (sorted by day, then start time). */
export async function forClass(classId) {
  return ok(timetable.filter((r) => r.classId === classId).sort(byDay));
}

/** Full weekly timetable for a teacher. */
export async function forTeacher(teacherId) {
  return ok(timetable.filter((r) => r.teacherId === teacherId).sort(byDay));
}

/** Today's schedule for a class (used on dashboards). */
export async function todayForClass(classId) {
  const day = WEEK_DAYS[new Date().getDay() - 1] ?? "Monday";
  return ok(
    timetable
      .filter((r) => r.classId === classId && r.day === day)
      .sort((a, b) => a.start.localeCompare(b.start)),
  );
}

/** Today's schedule for a teacher. */
export async function todayForTeacher(teacherId) {
  const day = WEEK_DAYS[new Date().getDay() - 1] ?? "Monday";
  return ok(
    timetable
      .filter((r) => r.teacherId === teacherId && r.day === day)
      .sort((a, b) => a.start.localeCompare(b.start)),
  );
}
