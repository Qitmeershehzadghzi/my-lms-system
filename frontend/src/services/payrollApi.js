import { apiFetch } from "./apiClient";

export const payrollApi = {
  async getMySlips() {
    return apiFetch("/payroll/my-slips");
  },
};
