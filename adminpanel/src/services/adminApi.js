/**
 * Admin API — SUPERADMIN platform operations.
 *   GET  /admin/pending-approvals
 *   GET  /admin/admins
 *   POST /admin/approve  { userId }
 *   POST /admin/reject   { userId }
 */
import { apiFetch } from "./apiClient";

export const adminApi = {
  async getPendingApprovals() {
    return apiFetch("/admin/pending-approvals");
  },
  async getAdmins() {
    return apiFetch("/admin/admins");
  },
  async approve(userId) {
    return apiFetch("/admin/approve", {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
  },
  async reject(userId) {
    return apiFetch("/admin/reject", {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
  },
};
