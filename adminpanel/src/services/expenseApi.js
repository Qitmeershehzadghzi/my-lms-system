import { apiFetch } from "./apiClient";

export const expenseApi = {
  async getExpenses(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/expenses${q ? `?${q}` : ""}`);
  },
  async getSummary(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/expenses/summary${q ? `?${q}` : ""}`);
  },
  async createExpense(data) {
    return apiFetch("/expenses", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async updateExpense(id, data) {
    return apiFetch(`/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  async deleteExpense(id) {
    return apiFetch(`/expenses/${id}`, {
      method: "DELETE",
    });
  },
};
