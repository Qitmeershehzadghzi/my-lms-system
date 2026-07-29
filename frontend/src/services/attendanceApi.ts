import { ok, type ApiResponse } from "./http";
import { attendance, type AttendanceRecord } from "@/utils/mockData";

export async function forUser(userId: string): Promise<ApiResponse<AttendanceRecord[]>> {
  return ok(attendance.filter((a) => a.userId === userId));
}

export async function forClassOnDate(
  classId: string,
  date: string
): Promise<ApiResponse<AttendanceRecord[]>> {
  return ok(attendance.filter((a) => a.classId === classId && a.date === date));
}

/** Persist a mark-attendance batch (mock — mutates the in-memory array). */
export async function markBatch(
  entries: { userId: string; classId: string; date: string; status: AttendanceRecord["status"] }[]
): Promise<ApiResponse<number>> {
  entries.forEach((e) => {
    const idx = attendance.findIndex(
      (a) => a.userId === e.userId && a.date === e.date && a.classId === e.classId
    );
    const rec: AttendanceRecord = { id: `${e.userId}-${e.date}`, ...e };
    if (idx >= 0) attendance[idx] = rec;
    else attendance.push(rec);
  });
  return ok(entries.length, `${entries.length} records saved`);
}

/** Simple summary stats for dashboards. */
export function summarize(records: AttendanceRecord[]) {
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
