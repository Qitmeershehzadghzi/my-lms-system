import { apiFetch } from "./apiClient";
import { LEAVE_STATUS, LEAVE_TYPES } from "@/utils/constants";

export const staffApi = {
  async getStaff() {
    return apiFetch("/staff");
  },
  async getStaffAttendance(filters) {
    const params = new URLSearchParams();
    if (filters?.from) params.append("from", filters.from);
    if (filters?.to) params.append("to", filters.to);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    const query = params.toString();
    return apiFetch(`/staff/attendance${query ? `?${query}` : ""}`);
  },
  /** Alias used by the staff attendance page. */
  async getAttendance(filters) {
    return this.getStaffAttendance(filters);
  },
  async markAttendance(payload) {
    return apiFetch("/staff/attendance", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getLeaveRequests() {
    return apiFetch("/staff/leave");
  },
  async getLeaves() {
    return apiFetch("/staff/leave");
  },
  async setLeaveStatus(id, status) {
    return apiFetch(`/staff/leave/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  },
  async updateLeaveStatus(id, payload) {
    const status = typeof payload === "string" ? payload : payload?.status;
    return this.setLeaveStatus(id, status);
  },
  async createLeave(payload) {
    return apiFetch("/staff/leave", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getLeaveTypeOptions() {
    return { success: true, data: [...LEAVE_TYPES] };
  },
  async getLeaveStatusOptions() {
    return { success: true, data: [...LEAVE_STATUS] };
  },
  async getLeaveCandidates() {
    const [tRes, sRes] = await Promise.all([apiFetch("/teachers"), apiFetch("/staff")]);
    const teachersList = (tRes.data || []).map((t) => ({
      id: t.id || t._id,
      name: t.name,
      type: "teacher",
    }));
    const staffList = (sRes.data || []).map((s) => ({
      id: s.id || s._id,
      name: s.name,
      type: "staff",
    }));
    return { success: true, data: [...teachersList, ...staffList] };
  },
};
