import { apiFetch } from "./apiClient";

export const contentApi = {
  async getContent(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.type && filters.type !== "all") params.append("type", filters.type);
    if (filters?.approval && filters.approval !== "all")
      params.append("approval", filters.approval);
    if (filters?.search) params.append("search", filters.search);
    const query = params.toString();
    return apiFetch(`/content${query ? `?${query}` : ""}`);
  },
  async createContent(payload) {
    const isFormData = payload instanceof FormData;
    return apiFetch("/content", {
      method: "POST",
      body: isFormData ? payload : JSON.stringify(payload),
      ...(isFormData ? { headers: { "Content-Type": null } } : {}),
    });
  },
  async uploadContent(payload) {
    return this.createContent(payload);
  },
  async updateContent(id, patch) {
    const isFormData = patch instanceof FormData;
    return apiFetch(`/content/${id}`, {
      method: "PUT",
      body: isFormData ? patch : JSON.stringify(patch),
      ...(isFormData ? { headers: { "Content-Type": null } } : {}),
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
