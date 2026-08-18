import { apiFetch } from "./apiClient";
import { FEE_TERMS } from "@/utils/constants";

export const feeApi = {
  // Fee Structures
  async getFeeStructures(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/structure${q ? `?${q}` : ""}`);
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
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/collection${q ? `?${q}` : ""}`);
  },
  async collectFee(data) {
    return apiFetch("/fees/collection", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Due Reports
  async getDueReports(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/due-reports${q ? `?${q}` : ""}`);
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
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/fees/challans${q ? `?${q}` : ""}`);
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
