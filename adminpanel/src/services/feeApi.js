import { apiFetch } from "./apiClient";
import { FEE_TERMS } from "@/utils/constants";

function cleanQuery(params = {}) {
  const clean = {};
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== "" && v !== "all" && v !== "undefined" && v !== "null") {
      clean[k] = v;
    }
  }
  const q = new URLSearchParams(clean).toString();
  return q ? `?${q}` : "";
}

export const feeApi = {
  // Fee Structures
  async getFeeStructures(params = {}) {
    return apiFetch(`/fees/structure${cleanQuery(params)}`);
  },
  async getStructure() {
    return apiFetch("/fees/structure");
  },
  async createFeeStructure(data) {
    return apiFetch("/fees/structure", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async updateFeeStructure(id, data) {
    return apiFetch(`/fees/structure/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  async deleteFeeStructure(id) {
    return apiFetch(`/fees/structure/${id}`, {
      method: "DELETE",
    });
  },

  // Fee Collections
  async getCollections(params = {}) {
    return apiFetch(`/fees/collection${cleanQuery(params)}`);
  },
  async collectFee(data) {
    return apiFetch("/fees/collection", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Due Reports
  async getDueReports(params = {}) {
    return apiFetch(`/fees/due-reports${cleanQuery(params)}`);
  },
  async getDueList(filters) {
    return this.getDueReports(filters);
  },

  // 3-Part Monthly Fee Challan Engine
  async generateBulkChallans(data) {
    return apiFetch("/fees/challans/generate-bulk", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async getChallans(params = {}) {
    return apiFetch(`/fees/challans${cleanQuery(params)}`);
  },
  async getChallanById(id) {
    return apiFetch(`/fees/challans/${id}`);
  },
  async payChallan(id, data) {
    return apiFetch(`/fees/challans/${id}/pay`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async submitOnlinePayment(id, data) {
    return apiFetch(`/fees/challans/${id}/pay-online`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async approveProof(id, data = {}) {
    return apiFetch(`/fees/challans/${id}/approve-proof`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async rejectProof(id, data = {}) {
    return apiFetch(`/fees/challans/${id}/reject-proof`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async getAnalytics(params = {}) {
    return apiFetch(`/fees/analytics${cleanQuery(params)}`);
  },
  async getDefaulters(params = {}) {
    return apiFetch(`/fees/defaulters${cleanQuery(params)}`);
  },
  async getBankDetails() {
    return apiFetch("/schools/bank-details");
  },
  async updateBankDetails(data) {
    return apiFetch("/schools/bank-details", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  getChallanPdfUrl(id) {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || "/api";
    return `${baseUrl}/fees/challans/${id}/pdf`;
  },

  // WhatsApp Automated Fee Reminders
  async sendReminders(data = {}) {
    return apiFetch("/fees/challans/send-reminders", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async sendSingleReminder(id) {
    return apiFetch(`/fees/challans/${id}/remind`, {
      method: "POST",
    });
  },

  async getTermOptions() {
    return { success: true, data: [...FEE_TERMS] };
  },
};
