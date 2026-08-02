/**
 * Auth API — login, logout, profile persistence for all three roles.
 * Uses localStorage today; swap function bodies for fetch(`${API_BASE_URL}/auth/…`).
 */
import { apiPath, ok } from "./apiClient";
import { demoAccounts, students, teachers, parents } from "@/utils/mockData";

const AUTH_BASE = apiPath("/auth");
const STORAGE_KEY = "lms.auth.user";

/** Returns the correct user pool for a role. */
function poolFor(role) {
  if (role === "student") return students;
  if (role === "teacher") return teachers;
  if (role === "parent") return parents;
  return [];
}

/** Attempts to authenticate against mock accounts (any demo role works). */
export async function login(email, password, role) {
  const acc = demoAccounts[role];
  const pool = poolFor(role);
  const user = pool.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? pool[0] ?? null;

  // MOCK-ONLY: any password of length ≥ 4 succeeds. Replace this whole body
  // with a real endpoint call when the backend is available.
  const passwordOk = acc && (password === acc.password || password.length >= 4);
  if (user && passwordOk) {
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return ok(user, "Welcome back");
  }
  return { success: false, data: null, message: "Invalid credentials" };
}

export async function logout() {
  if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
  return ok(null, "Signed out");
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
  const current = getStoredUser();
  if (!current) return { success: false, data: null, message: "Not signed in" };
  const updated = { ...current, ...patch };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return ok(updated, "Profile updated");
}
