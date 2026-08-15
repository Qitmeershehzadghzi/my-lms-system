import { apiFetch } from "./apiClient";

export const timetableApi = {
  async getTimetable(params) {
    let q = "";
    if (typeof params === "string") {
      if (params && params !== "all") q = `classId=${params}`;
    } else if (params && typeof params === "object") {
      q = new URLSearchParams(params).toString();
    }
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
  async saveSlot(payload) {
    return this.createPeriod(payload);
  },
  async updatePeriod(id, payload) {
    return apiFetch(`/timetable/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async deletePeriod(id) {
    return apiFetch(`/timetable/${id}`, {
      method: "DELETE",
    });
  },
};
