import { apiFetch } from "./apiClient";

export const schoolApi = {
  async getSchools() {
    return apiFetch("/schools");
  },
  async createSchool(payload) {
    return apiFetch("/schools", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getAcademicYears() {
    return apiFetch("/settings/academic-years");
  },
  async setCurrentYear(id) {
    return apiFetch(`/settings/academic-years/${id}/set-current`, {
      method: "PUT",
    });
  },
};

