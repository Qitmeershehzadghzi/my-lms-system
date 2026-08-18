import { apiFetch } from "./apiClient";

export const financeApi = {
  async getOverview(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/finance/overview${q ? `?${q}` : ""}`);
  },
};
