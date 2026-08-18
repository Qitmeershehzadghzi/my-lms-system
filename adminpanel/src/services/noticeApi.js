import { apiFetch } from "./apiClient";
import { NOTICE_CATEGORIES } from "@/utils/constants";

export const noticeApi = {
  async getNotices(filters) {
    const params = new URLSearchParams();
    if (filters?.category && filters.category !== "all")
      params.append("category", filters.category);
    if (filters?.audience && filters.audience !== "all")
      params.append("audience", filters.audience);
    const query = params.toString();
    return apiFetch(`/notices${query ? `?${query}` : ""}`);
  },
  async createNotice(payload) {
    return apiFetch("/notices", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateNotice(id, patch) {
    return apiFetch(`/notices/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async deleteNotice(id) {
    return apiFetch(`/notices/${id}`, {
      method: "DELETE",
    });
  },
  async getCategoryOptions() {
    return { success: true, data: [...NOTICE_CATEGORIES] };
  },
};
