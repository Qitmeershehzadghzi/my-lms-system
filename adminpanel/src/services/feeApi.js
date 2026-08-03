import { apiFetch } from "./apiClient";
import { FEE_TERMS } from "@/utils/constants";

export const feeApi = {
  async getStructure() {
    return apiFetch("/fees/structure");
  },
  async updateStructure(id, amount) {
    return apiFetch(`/fees/structure/${id}`, {
      method: "PUT",
      body: JSON.stringify({ amount }),
    });
  },
  async getRecords(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.term && filters.term !== "all") params.append("term", filters.term);
    if (filters?.status && filters.status !== "all") params.append("status", filters.status);
    if (filters?.search) params.append("search", filters.search);
    const query = params.toString();
    return apiFetch(`/fees/records${query ? `?${query}` : ""}`);
  },
  /** Record a payment against a student's fee record. */
  async recordPayment(recordId, amount, method) {
    return apiFetch(`/fees/${recordId}/record-payment`, {
      method: "POST",
      body: JSON.stringify({ amount, method }),
    });
  },
  /** Students with outstanding balances for due reports. */
  async getDueList(filters) {
    const params = new URLSearchParams();
    if (filters?.classId && filters.classId !== "all") params.append("classId", filters.classId);
    if (filters?.term && filters.term !== "all") params.append("term", filters.term);
    const query = params.toString();
    return apiFetch(`/fees/due${query ? `?${query}` : ""}`);
  },
  /** Daily fee collection trend for the dashboard chart. */
  async getCollectionTrend(days = 7) {
    return apiFetch(`/fees/collection-trend?days=${days}`);
  },
  async getTermOptions() {
    return { success: true, data: [...FEE_TERMS] };
  },
};

