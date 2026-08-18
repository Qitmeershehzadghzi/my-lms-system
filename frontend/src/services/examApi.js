import { apiFetch } from "./apiClient";

export const examApi = {
  async getExams(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/exams${q ? `?${q}` : ""}`);
  },
  async createExam(payload) {
    return apiFetch("/exams", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateExam(id, payload) {
    return apiFetch(`/exams/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async deleteExam(id) {
    return apiFetch(`/exams/${id}`, {
      method: "DELETE",
    });
  },
  async getResults(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/exams/results${q ? `?${q}` : ""}`);
  },
  async getMyResults() {
    return apiFetch("/exams/my-results");
  },
  async getChildResults(studentId) {
    return apiFetch(`/exams/child-results/${studentId}`);
  },
  async getMeritList(params) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/exams/merit-list${q ? `?${q}` : ""}`);
  },
  async enterResults(payload) {
    return apiFetch("/exams/results", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  getReportCardPdfUrl(studentId, examId) {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || "/api";
    return `${baseUrl}/exams/results/student/${studentId}/pdf${examId ? `?examId=${examId}` : ""}`;
  },
};
