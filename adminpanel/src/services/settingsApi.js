import { apiFetch } from "./apiClient";

export const settingsApi = {
  async getSettings() {
    return apiFetch("/settings");
  },
  async updateSettings(payload) {
    return apiFetch("/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async getProfile() {
    return apiFetch("/settings/profile");
  },
  async updateProfile(patch) {
    return apiFetch("/settings/profile", {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async getAdmins() {
    return apiFetch("/settings/admins");
  },
  async addAdmin(payload) {
    return apiFetch("/settings/admins", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async removeAdmin(id) {
    return apiFetch(`/settings/admins/${id}`, {
      method: "DELETE",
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
