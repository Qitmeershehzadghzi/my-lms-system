import { apiFetch } from "./apiClient";

export const feeApi = {
  async getFeeStructures(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/structure${q ? `?${q}` : ""}`);
  },
  async createFeeStructure(payload) {
    return apiFetch("/fees/structure", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async updateFeeStructure(id, payload) {
    return apiFetch(`/fees/structure/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  async deleteFeeStructure(id) {
    return apiFetch(`/fees/structure/${id}`, {
      method: "DELETE",
    });
  },
  async getCollections(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/collection${q ? `?${q}` : ""}`);
  },
  async collectFee(payload) {
    return apiFetch("/fees/collection", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getDueReports(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/due-reports${q ? `?${q}` : ""}`);
  },
  async getMyStatus() {
    return apiFetch("/fees/my-status");
  },
  async getChildStatus(studentId) {
    return apiFetch(`/fees/child-status/${studentId}`);
  },
  // 3-Part Challans
  async getChallans(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/challans${q ? `?${q}` : ""}`);
  },
  getChallanPdfUrl(id) {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || "/api";
    return `${baseUrl}/fees/challans/${id}/pdf`;
  },
};
