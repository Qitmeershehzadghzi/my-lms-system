/**
 * School + Campus API — matches the backend /schools routes exactly.
 *   POST /schools                        (admin, superadmin)
 *   GET  /schools                        (admin sees own, superadmin sees all)
 *   GET  /schools/:schoolId
 *   PUT  /schools/:schoolId
 *   POST /schools/:schoolId/campuses
 *   GET  /schools/:schoolId/campuses
 *   PUT  /schools/:schoolId/campuses/:campusId
 */
import { apiFetch } from "./apiClient";

export const schoolApi = {
  async getSchools() {
    return apiFetch("/schools");
  },
  async getSchool(id) {
    return apiFetch(`/schools/${id}`);
  },
  async createSchool(payload) {
    return apiFetch("/schools", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateSchool(id, patch) {
    return apiFetch(`/schools/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async getCampuses(schoolId) {
    const target = schoolId || "mine";
    return apiFetch(`/schools/${target}/campuses`);
  },
  async createCampus(schoolId, payload) {
    const target = schoolId || "mine";
    return apiFetch(`/schools/${target}/campuses`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateCampus(schoolId, campusId, patch) {
    const target = schoolId || "mine";
    return apiFetch(`/schools/${target}/campuses/${campusId}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },

  /* ── School-creation requests (admin submits → superadmin approves) ── */
  async createSchoolRequest(payload) {
    return apiFetch("/school-requests", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getMySchoolRequest() {
    return apiFetch("/school-requests/mine");
  },
  async getSchoolRequests(status) {
    const params = new URLSearchParams();
    if (status && status !== "all") params.append("status", status);
    const query = params.toString();
    return apiFetch(`/school-requests${query ? `?${query}` : ""}`);
  },
  async approveSchoolRequest(id) {
    return apiFetch(`/school-requests/${id}/approve`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },
  async rejectSchoolRequest(id, reason) {
    return apiFetch(`/school-requests/${id}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason: reason || "" }),
    });
  },
};
