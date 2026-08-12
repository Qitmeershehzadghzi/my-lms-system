import { apiFetch } from "./apiClient";

export const classApi = {
  async getClasses() {
    return apiFetch("/classes");
  },
  async getClass(id) {
    return apiFetch(`/classes/${id}`);
  },
  /** Students enrolled in a class (for rosters). */
  async getRoster(classId) {
    return apiFetch(`/classes/${classId}/roster`);
  },
  async createClass(payload) {
    return apiFetch("/classes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateClass(id, patch) {
    return apiFetch(`/classes/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async deleteClass(id) {
    return apiFetch(`/classes/${id}`, {
      method: "DELETE",
    });
  },
};

