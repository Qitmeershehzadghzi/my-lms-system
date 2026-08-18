import { apiFetch } from "./apiClient";

export const attendanceApi = {
  /** Mark attendance from a scanned QR or GR number payload. */
  async scanQr(qrCode, status = "present") {
    return apiFetch("/attendance/scan", {
      method: "POST",
      body: JSON.stringify({ qrCode, status }),
    });
  },
  async getDashboardStats() {
    return apiFetch("/attendance/dashboard-stats");
  },
  async getWeeklyTrend(days = 7) {
    return apiFetch(`/attendance/weekly-trend?days=${days}`);
  },
  async getClassComparison() {
    return apiFetch("/attendance/class-comparison");
  },
  async getStatusBreakdown() {
    return apiFetch("/attendance/status-breakdown");
  },
  async getRecords(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.personType && filters.personType !== "all")
      params.append("personType", filters.personType);
    if (filters?.personId && filters.personId !== "all")
      params.append("personId", filters.personId);
    if (filters?.from) params.append("from", filters.from);
    if (filters?.to) params.append("to", filters.to);
    const query = params.toString();
    return apiFetch(`/attendance/reports${query ? `?${query}` : ""}`);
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
  async markAttendance(personId, personType) {
    return apiFetch("/attendance/scan", {
      method: "POST",
      body: JSON.stringify({ personId, personType }),
    });
  },
  async getRecentActivity() {
    return apiFetch("/attendance/recent-activity");
  },
  /** Dispatches instant WhatsApp absence alerts to parents of absent students. */
  async sendAbsentAlerts(payload = {}) {
    return apiFetch("/attendance/send-absent-alerts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
