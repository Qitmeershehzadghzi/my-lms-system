/**
 * School + Campus API — matches the backend /schools routes exactly.
 *   GET  /schools                        (admin sees own school)
 *   GET  /schools/:schoolId
 *   PUT  /schools/:schoolId
 *   POST /schools/:schoolId/campuses
 *   GET  /schools/:schoolId/campuses
 *
 * Super-admin-only operations (school creation requests, approving/rejecting
 * requests, cross-tenant campus management) live in the separate superadmin
 * portal and are intentionally NOT exposed here.
 */
import { apiFetch } from "./apiClient";

const toTarget = (val) => {
  if (!val || val === "mine") return "mine";
  if (typeof val === "string") {
    return val === "[object Object]" || val.includes("[object") ? "mine" : val.trim();
  }
  if (typeof val === "object") {
    return val.id || val._id || val.schoolId || "mine";
  }
  return String(val);
};

export const schoolApi = {
  async getSchools() {
    return apiFetch("/schools");
  },
  async updateSchool(id, patch) {
    return apiFetch(`/schools/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async getCampuses(schoolId) {
    const target = toTarget(schoolId);
    return apiFetch(`/schools/${target}/campuses`);
  },
  async createCampus(schoolId, payload) {
    const target = toTarget(schoolId);
    return apiFetch(`/schools/${target}/campuses`, {
      method: "POST",
      body: JSON.stringify(payload),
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
};
