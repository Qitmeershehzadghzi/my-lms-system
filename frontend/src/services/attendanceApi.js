/**
 * Attendance API — records, history, and batch marking.
 */
import { apiFetch } from "./apiClient";

export async function forUser(userId) {
  return apiFetch(`/attendance/for-user/${userId}`);
}

export async function forClassOnDate(classId, date) {
  return apiFetch(`/attendance/for-class-on-date?classId=${classId}&date=${date}`);
}

/** Persist a mark-attendance batch. */
export async function markBatch(entries) {
  return apiFetch("/attendance/mark-batch", {
    method: "POST",
    body: JSON.stringify(entries),
  });
}

/** Simple summary stats for dashboards. */
export function summarize(records) {
  const total = records.length || 1;
  const present = records.filter((r) => r.status === "present").length;
  const late = records.filter((r) => r.status === "late").length;
  const absent = records.filter((r) => r.status === "absent").length;
  return {
    present,
    late,
    absent,
    total: records.length,
    percentage: Math.round(((present + late * 0.5) / total) * 100),
  };
}
