/**
 * Principal API — matches the backend /principals routes exactly.
 *   POST   /principals                  (admin, superadmin)
 *   GET    /principals?campusId=&status=&search=
 *   GET    /principals/:id
 *   PUT    /principals/:id
 *   DELETE /principals/:id
 *   PUT    /principals/:id/status  { status: "active" | "inactive" }
 *   PUT    /principals/:id/reset-password  { password? }
 *   GET    /principals/:id/id-card
 */
import { apiFetch } from "./apiClient";

export const principalApi = {
  async getPrincipals(filters) {
    const params = new URLSearchParams();
    if (filters?.campusId && filters.campusId !== "all")
      params.append("campusId", filters.campusId);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.search) params.append("search", filters.search);
    const query = params.toString();
    return apiFetch(`/principals${query ? `?${query}` : ""}`);
  },
  async getPrincipal(id) {
    return apiFetch(`/principals/${id}`);
  },
  async createPrincipal(payload) {
    return apiFetch("/principals", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updatePrincipal(id, patch) {
    return apiFetch(`/principals/${id}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
  },
  async deletePrincipal(id) {
    return apiFetch(`/principals/${id}`, {
      method: "DELETE",
    });
  },
  async setStatus(id, status) {
    return apiFetch(`/principals/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  },
  async resetPassword(id) {
    return apiFetch(`/principals/${id}/reset-password`, {
      method: "PUT",
      body: JSON.stringify({}),
    });
  },
};
