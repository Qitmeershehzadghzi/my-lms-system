import { apiFetch } from "./apiClient";

export const payrollApi = {
  async getPayroll(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/payroll${q ? `?${q}` : ""}`);
  },
  async generateMonthlyPayroll(data) {
    return apiFetch("/payroll/generate-bulk", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async paySalary(id, data) {
    return apiFetch(`/payroll/${id}/pay`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  async getSalaryStructures(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/payroll/structures${q ? `?${q}` : ""}`);
  },
  async saveSalaryStructure(data) {
    return apiFetch("/payroll/structures", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async getMySlips() {
    return apiFetch("/payroll/my-slips");
  },
};
