import { apiFetch } from "./apiClient";

export async function forUser(userId) {
  return apiFetch(`/attendance/for-user/${userId}`);
}

export async function forClassOnDate(classId, date) {
  const q = date ? `?date=${encodeURIComponent(date)}` : "";
  return apiFetch(`/attendance/class/${classId}${q}`);
}

export async function markBatch(entries) {
  return apiFetch("/attendance/batch", {
    method: "POST",
    body: JSON.stringify(entries),
  });
}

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

export const attendanceApi = {
  async getMyAttendance() {
    return apiFetch("/attendance/my");
  },
  async getChildAttendance(studentId) {
    return apiFetch(`/attendance/child/${studentId}`);
  },
  async scanQr(qrCode) {
    return apiFetch("/attendance/scan", {
      method: "POST",
      body: JSON.stringify({ qrCode }),
    });
  },
  /** Attendance already saved for a class on a given date (defaults to today). */
  async getClassAttendance(classId, date) {
    return forClassOnDate(classId, date);
  },
  async markBatch(payload) {
    return apiFetch("/attendance/batch", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getReports(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/attendance/reports${q ? `?${q}` : ""}`);
  },
};
