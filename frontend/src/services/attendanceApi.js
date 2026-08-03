/**
 * Attendance API — records, history, and batch marking.
 * Mock data today; endpoints will live under `${API_BASE_URL}/attendance`.
 */
import { apiPath, ok } from "./apiClient";

const ATTENDANCE_BASE = apiPath("/attendance");
import { attendance } from "@/utils/mockData";

export async function forUser(userId) {
  return ok(attendance.filter((a) => a.userId === userId));
}

export async function forClassOnDate(classId, date) {
  return ok(attendance.filter((a) => a.classId === classId && a.date === date));
}

/** Persist a mark-attendance batch (mock — mutates the in-memory array). */
export async function markBatch(entries) {
  entries.forEach((e) => {
    const idx = attendance.findIndex(
      (a) => a.userId === e.userId && a.date === e.date && a.classId === e.classId,
    );
    const rec = { id: `${e.userId}-${e.date}`, ...e };
    if (idx >= 0) attendance[idx] = rec;
    else attendance.push(rec);
  });
  return ok(entries.length, `${entries.length} records saved`);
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
