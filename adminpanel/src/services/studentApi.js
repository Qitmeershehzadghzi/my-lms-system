import { apiFetch } from "./apiClient";

export const studentApi = {
  async getStudents(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.campusId) params.append("campusId", filters.campusId);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.search) params.append("search", filters.search);
    const query = params.toString();
    return apiFetch(`/students${query ? `?${query}` : ""}`);
  },
  async getStudent(id) {
    return apiFetch(`/students/${id}`);
  },
  async createStudent(payload) {
    return apiFetch("/students", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async bulkImport(payload) {
    return apiFetch("/students/bulk-import", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateStudent(id, patch) {
    return apiFetch(`/students/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async deleteStudent(id) {
    return apiFetch(`/students/${id}`, {
      method: "DELETE",
    });
  },
  async resetPassword(id, body = {}) {
    return apiFetch(`/students/${id}/reset-password`, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  },
};
