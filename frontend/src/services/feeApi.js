import { apiFetch } from "./apiClient";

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
  async getFeeStructures(params = {}) {
    return apiFetch(`/fees/structure${cleanQuery(params)}`);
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
    return apiFetch(`/fees/collection${cleanQuery(params)}`);
  },
  async collectFee(payload) {
    return apiFetch("/fees/collection", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  async getDueReports(params = {}) {
    return apiFetch(`/fees/due-reports${cleanQuery(params)}`);
  },
  async getMyStatus() {
    return apiFetch("/fees/my-status");
  },
  async getChildStatus(studentId) {
    return apiFetch(`/fees/child-status/${studentId}`);
  },
  // 3-Part Challans & Online Payment
  async getChallans(params = {}) {
    return apiFetch(`/fees/challans${cleanQuery(params)}`);
  },
  async getChallanById(id) {
    return apiFetch(`/fees/challans/${id}`);
  },
  async submitOnlinePayment(id, data) {
    return apiFetch(`/fees/challans/${id}/pay-online`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async getBankDetails() {
    return apiFetch("/schools/bank-details");
  },
  getChallanPdfUrl(id) {
    const baseUrl =
      import.meta.env.VITE_API_BASE_URL ||
      (typeof window !== "undefined" && window.location.origin.includes("vercel.app")
        ? "https://my-lms-back-alpha.vercel.app/api"
        : "http://localhost:5000/api");
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("lms.auth.token") || localStorage.getItem("token") || ""
        : "";
    return `${baseUrl}/fees/challans/${id}/pdf${token ? `?token=${encodeURIComponent(token)}` : ""}`;
  },
};
