/**
 * Auth API — login, logout, refresh, OTP, password recovery and profile for
 * all three portal roles (student, teacher, parent).
 *
 * Backend contract (single source of truth):
 *   POST /auth/login          { identifier, password, role } → { accessToken, refreshToken, user, pending, mustChangePassword }
 *   POST /auth/refresh        { refreshToken }               → { accessToken, refreshToken, user }
 *   POST /auth/logout         { refreshToken }               → { success }
 *   POST /auth/change-password{ currentPassword, newPassword } → { changed, accessToken, refreshToken }
 *   POST /auth/forgot-password{ email }                      → { email, devOtp? }
 *   POST /auth/reset-password { email, otp, newPassword }    → { accessToken, refreshToken, user }
 *   POST /auth/verify-otp     { email, otp }
 *   POST /auth/resend-otp     { email }
 *   GET  /auth/me
 *   PUT  /auth/update-profile { name?, email?, phone? }
 */
import { apiFetch } from "./apiClient";

const AUTH_BASE = "/auth";
const STORAGE_KEY = "lms.auth.user";
const TOKEN_KEY = "lms.auth.token";
const REFRESH_KEY = "lms.auth.refresh";

export async function login(identifier, password, role) {
  const res = await apiFetch(`${AUTH_BASE}/login`, {
    method: "POST",
    body: JSON.stringify({ identifier, password, role }),
  });

  if (res.success && res.data) {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.user));
      localStorage.setItem(TOKEN_KEY, res.data.accessToken);
      localStorage.setItem(REFRESH_KEY, res.data.refreshToken);
    }
  }
  return res;
}

export async function logout() {
  if (typeof window !== "undefined") {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (refreshToken) {
      // Best-effort server-side revoke; local cleanup happens regardless.
      await apiFetch(`${AUTH_BASE}/logout`, {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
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

/** Persists fresh tokens + user after login / refresh / reset. */
function persistSession(session) {
  if (!session) return;
  if (typeof window === "undefined") return;
  if (session.accessToken) localStorage.setItem(TOKEN_KEY, session.accessToken);
  if (session.refreshToken) localStorage.setItem(REFRESH_KEY, session.refreshToken);
  if (session.user) localStorage.setItem(STORAGE_KEY, JSON.stringify(session.user));
}

/** POST /auth/refresh — rotate refresh token into a fresh pair. */
export async function refresh() {
  const refreshToken =
    typeof window !== "undefined" ? localStorage.getItem(REFRESH_KEY) : null;
  if (!refreshToken) return { success: false, message: "No refresh token", data: null };
  const res = await apiFetch(`${AUTH_BASE}/refresh`, {
    method: "POST",
    body: JSON.stringify({ refreshToken }),
  });
  if (res.success && res.data) persistSession(res.data);
  return res;
}

/** POST /auth/change-password — replaces a temporary password. */
export async function changePassword(currentPassword, newPassword) {
  const res = await apiFetch(`${AUTH_BASE}/change-password`, {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  if (res.success && res.data) persistSession(res.data);
  return res;
}

/** POST /auth/forgot-password — issues a one-time reset OTP. */
export async function forgotPassword(email) {
  return apiFetch(`${AUTH_BASE}/forgot-password`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

/** POST /auth/reset-password — OTP + new password, returns fresh tokens. */
export async function resetPassword(email, otp, newPassword) {
  const res = await apiFetch(`${AUTH_BASE}/reset-password`, {
    method: "POST",
    body: JSON.stringify({ email, otp, newPassword }),
  });
  if (res.success && res.data) persistSession(res.data);
  return res;
}

/** POST /auth/verify-otp — verify the registration OTP. */
export async function verifyOtp(email, otp) {
  return apiFetch(`${AUTH_BASE}/verify-otp`, {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  });
}

/** POST /auth/resend-otp — request a fresh OTP. */
export async function resendOtp(email) {
  return apiFetch(`${AUTH_BASE}/resend-otp`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

/** GET /auth/me — current user + school + campus. */
export async function getMe() {
  return apiFetch(`${AUTH_BASE}/me`);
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
