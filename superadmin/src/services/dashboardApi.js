/**
 * Dashboard API — role-aware single endpoint from the backend.
 * Every count comes from the backend; nothing is hardcoded.
 */
import { apiFetch } from "./apiClient";

/** GET /dashboard — returns role-specific counts/lists/module availability. */
export const dashboardApi = {
  async get() {
    return apiFetch("/dashboard");
  },
};
