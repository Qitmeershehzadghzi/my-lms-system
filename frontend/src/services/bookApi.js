import { apiFetch } from "./apiClient";

export const bookApi = {
  async getBooks(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/books${q ? `?${q}` : ""}`);
  },
  async getBorrowed() {
    return apiFetch("/books/borrowed");
  },
};
