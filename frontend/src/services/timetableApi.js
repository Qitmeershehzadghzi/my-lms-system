import { apiFetch } from "./apiClient";

export const timetableApi = {
  async getTimetable(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/timetable${q ? `?${q}` : ""}`);
  },
  async getMyTimetable() {
    return apiFetch("/timetable/my");
  },
  async createPeriod(payload) {
    return apiFetch("/timetable", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async deletePeriod(id) {
    return apiFetch(`/timetable/${id}`, {
      method: "DELETE",
    });
  },
};
