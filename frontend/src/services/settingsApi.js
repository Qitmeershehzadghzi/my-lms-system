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
};
