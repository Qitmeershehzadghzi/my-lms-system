import { apiFetch } from "./apiClient";

export const staffApi = {
  async getAttendance(filters) {
    const params = new URLSearchParams();
    if (filters?.from) params.append("from", filters.from);
    if (filters?.to) params.append("to", filters.to);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    const query = params.toString();
    return apiFetch(`/staff/attendance${query ? `?${query}` : ""}`);
  },
  async markAttendance(payload) {
    return apiFetch("/staff/attendance", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getLeaves() {
    return apiFetch("/staff/leave");
  },
  async applyLeave(payload) {
    return apiFetch("/staff/leave", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateLeaveStatus(id, payload) {
    return apiFetch(`/staff/leave/${id}/status`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
};
