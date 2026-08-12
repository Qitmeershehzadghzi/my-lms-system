import { apiFetch } from "./apiClient";

export const noticeApi = {
  async getNotices() {
    return apiFetch("/notices");
  },
  async createNotice(payload) {
    return apiFetch("/notices", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateNotice(id, payload) {
    return apiFetch(`/notices/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async deleteNotice(id) {
    return apiFetch(`/notices/${id}`, {
      method: "DELETE",
    });
  },
};
