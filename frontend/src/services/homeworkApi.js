import { apiFetch } from "./apiClient";

export const homeworkApi = {
  async getHomework(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/homework${q ? `?${q}` : ""}`);
  },
  async createHomework(payload) {
    return apiFetch("/homework", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateHomework(id, payload) {
    return apiFetch(`/homework/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async deleteHomework(id) {
    return apiFetch(`/homework/${id}`, {
      method: "DELETE",
    });
  },
  async submitHomework(id, payload) {
    return apiFetch(`/homework/${id}/submit`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getSubmissions(id) {
    return apiFetch(`/homework/${id}/submissions`);
  },
  async gradeSubmission(submissionId, payload) {
    return apiFetch(`/homework/submissions/${submissionId}/grade`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
};
