import { apiFetch } from "./apiClient";

export const bookApi = {
  async getBooks() {
    return apiFetch("/books");
  },
  async getBorrowed() {
    return apiFetch("/books/borrowed");
  },
};
