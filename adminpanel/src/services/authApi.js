/** Real auth service using backend API. Session persists in localStorage. */
import { apiFetch } from "./apiClient";

const AUTH_BASE = "/auth";
const STORAGE_KEY = "school.admin.session";
const TOKEN_KEY = "lms.auth.token";

export const authApi = {
  async registerSchool(payload) {
    const res = await apiFetch(`${AUTH_BASE}/register-school`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (res.success && res.data && typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.user));
      localStorage.setItem(TOKEN_KEY, res.data.accessToken);
    }
    return res;
  },
  async login(email, password, role = "Super Admin") {
    const res = await apiFetch(`${AUTH_BASE}/login`, {
      method: "POST",
      body: JSON.stringify({ email, password, role }),
    });

    if (res.success && res.data) {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.user));
        // Use the same token key as apiClient
        localStorage.setItem(TOKEN_KEY, res.data.accessToken);
      }
    }
    return res;
  },
  
  async logout() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
    return { success: true, data: null, message: "Signed out" };
  },
  
  /** Synchronous read used on hydration to restore an existing session. */
  getStoredSession() {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
};
