import { apiFetch } from "./apiClient";

export const examApi = {
  async getExams() {
    return apiFetch("/exams");
  },
  async createExam(payload) {
    return apiFetch("/exams", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateExam(id, patch) {
    return apiFetch(`/exams/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async deleteExam(id) {
    return apiFetch(`/exams/${id}`, {
      method: "DELETE",
    });
  },
  async setPublished(id, published) {
    return apiFetch(`/exams/${id}/publish`, {
      method: "PUT",
      body: JSON.stringify({ published }),
    });
  },
  /** All result rows for an exam, optionally filtered by class. */
  async getResults(examId, classId) {
    const params = new URLSearchParams();
    if (examId) params.append("examId", examId);
    if (classId && classId !== "all") params.append("classId", classId);
    const query = params.toString();
    return apiFetch(`/exams/results/for-class${query ? `?${query}` : ""}`);
  },
  /** Subjects with marks for a single student across an exam (report card). */
  async getStudentReport(examId, studentId) {
    return apiFetch(`/exams/results/for-student/${studentId}`);
  },
  async updateResult(id, marks) {
    return apiFetch(`/exams/results/${id}`, {
      method: "PUT",
      body: JSON.stringify({ marks }),
    });
  },
  /** Ranked list of students for a class + exam by average percentage. */
  async getMeritList(examId, classId) {
    const params = new URLSearchParams();
    if (examId) params.append("examId", examId);
    if (classId && classId !== "all") params.append("classId", classId);
    const query = params.toString();
    return apiFetch(`/exams/merit-list${query ? `?${query}` : ""}`);
  },
  getReportCardPdfUrl(studentId, examId) {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || "/api";
    return `${baseUrl}/exams/results/student/${studentId}/pdf${examId ? `?examId=${examId}` : ""}`;
  },
};
