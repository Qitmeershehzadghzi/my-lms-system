import { apiFetch } from "./apiClient";

export const bookApi = {
  async getBooks(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/books${q ? `?${q}` : ""}`);
  },
  async createBook(data) {
    return apiFetch("/books", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async updateBook(id, data) {
    return apiFetch(`/books/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },
  async deleteBook(id) {
    return apiFetch(`/books/${id}`, {
      method: "DELETE",
    });
  },
  async getIssuedBooks(params = {}) {
    const q = new URLSearchParams(params).toString();
    return apiFetch(`/books/borrowed${q ? `?${q}` : ""}`);
  },
  async issueBook(data) {
    return apiFetch("/books/issue", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  async returnBook(borrowId) {
    return apiFetch(`/books/return/${borrowId}`, {
      method: "PUT",
    });
  },
};
