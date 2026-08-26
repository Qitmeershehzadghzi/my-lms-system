import { apiFetch } from "./apiClient";

export const parentApi = {
  async getParents(filters) {
    const params = new URLSearchParams();
    if (filters?.search) params.append("search", filters.search);
    const query = params.toString();
    return apiFetch(`/parents${query ? `?${query}` : ""}`);
  },
  async createParent(payload) {
    return apiFetch("/parents", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateParent(id, patch) {
    return apiFetch(`/parents/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async deleteParent(id) {
    return apiFetch(`/parents/${id}`, {
      method: "DELETE",
    });
  },
  async resetPassword(id, payload = {}) {
    return apiFetch(`/parents/${id}/reset-password`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
};
