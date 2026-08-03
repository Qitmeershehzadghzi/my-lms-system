import { apiFetch } from "./apiClient";

export const contentApi = {
  async getContent(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.type && filters.type !== "all") params.append("type", filters.type);
    if (filters?.approval && filters.approval !== "all") params.append("approval", filters.approval);
    if (filters?.search) params.append("search", filters.search);
    const query = params.toString();
    return apiFetch(`/content${query ? `?${query}` : ""}`);
  },
  async createContent(payload) {
    return apiFetch("/content", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateContent(id, patch) {
    return apiFetch(`/content/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async setApproval(id, approval) {
    return apiFetch(`/content/${id}/approval`, {
      method: "PUT",
      body: JSON.stringify({ approval }),
    });
  },
  async deleteContent(id) {
    return apiFetch(`/content/${id}`, {
      method: "DELETE",
    });
  },
};

