import { apiFetch } from "./apiClient";

export const attendanceApi = {
  /** Aggregate numbers for the dashboard stat cards. */
  async getDashboardStats() {
    return apiFetch("/attendance/dashboard-stats");
  },
  /** Attendance percentage per day for the last `days` days. */
  async getWeeklyTrend(days = 7) {
    return apiFetch(`/attendance/weekly-trend?days=${days}`);
  },
  /** Attendance percentage per class over the whole history. */
  async getClassComparison() {
    return apiFetch("/attendance/class-comparison");
  },
  /** Overall present/late/absent split for donut charts. */
  async getStatusBreakdown() {
    return apiFetch("/attendance/status-breakdown");
  },
  async getRecords(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.personType && filters.personType !== "all") params.append("personType", filters.personType);
    if (filters?.personId && filters.personId !== "all") params.append("personId", filters.personId);
    if (filters?.from) params.append("from", filters.from);
    if (filters?.to) params.append("to", filters.to);
    const query = params.toString();
    return apiFetch(`/attendance/records${query ? `?${query}` : ""}`);
  },
  /** Mark attendance from a scanned QR payload (person id). */
  async markAttendance(personId, personType) {
    return apiFetch("/attendance/scan", {
      method: "POST",
      body: JSON.stringify({ personId, personType }),
    });
  },
  async getRecentActivity() {
    return apiFetch("/attendance/recent-activity");
  },
};

