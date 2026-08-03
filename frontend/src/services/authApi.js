/**
 * Auth API — login, logout, profile persistence for all three roles.
 */
import { apiFetch } from "./apiClient";

const AUTH_BASE = "/auth";
const STORAGE_KEY = "lms.auth.user";
const TOKEN_KEY = "lms.auth.token";

export async function login(email, password, role) {
  const res = await apiFetch(`${AUTH_BASE}/login`, {
    method: "POST",
    body: JSON.stringify({ email, password, role }),
  });

  if (res.success && res.data) {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.user));
      localStorage.setItem(TOKEN_KEY, res.data.accessToken);
    }
  }
  return res;
}

export async function logout() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }
  return { success: true, data: null, message: "Signed out" };
}

export function getStoredUser() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function updateProfile(patch) {
  const res = await apiFetch(`${AUTH_BASE}/update-profile`, {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  
  if (res.success && res.data) {
    if (typeof window !== "undefined") {
      const current = getStoredUser() || {};
      const updated = { ...current, ...res.data };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      res.data = updated;
    }
  }
  return res;
}
