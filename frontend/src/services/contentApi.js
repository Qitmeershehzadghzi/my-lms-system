import { apiFetch } from "./apiClient";

export const contentApi = {
  async getContent(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/content${q ? `?${q}` : ""}`);
  },
  async uploadContent(payload) {
    return apiFetch("/content", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async deleteContent(id) {
    return apiFetch(`/content/${id}`, {
      method: "DELETE",
    });
  },
};
