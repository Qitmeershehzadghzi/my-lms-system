import { apiFetch } from "./apiClient";

export const teacherApi = {
  async getTeachers(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.campusId) params.append("campusId", filters.campusId);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.search) params.append("search", filters.search);
    const query = params.toString();
    return apiFetch(`/teachers${query ? `?${query}` : ""}`);
  },
  async createTeacher(payload) {
    return apiFetch("/teachers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async bulkImport(payload) {
    return apiFetch("/teachers/bulk-import", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateTeacher(id, patch) {
    return apiFetch(`/teachers/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async deleteTeacher(id) {
    return apiFetch(`/teachers/${id}`, {
      method: "DELETE",
    });
  },
  async resetPassword(id) {
    return apiFetch(`/teachers/${id}/reset-password`, {
      method: "PUT",
      body: JSON.stringify({}),
    });
  },
};
