/** Real auth service using the backend API. Session persists in localStorage. */
import { apiFetch } from "./apiClient";

const AUTH_BASE = "/auth";
const STORAGE_KEY = "school.admin.session";
const TOKEN_KEY = "lms.auth.token";
const REFRESH_KEY = "lms.auth.refresh";

export const authApi = {
  /**
   * POST /auth/register — School Admin self-signup.
   * Creates a pending admin and emails a 6-digit OTP (devOtp returned in
   * non-production). body: { name, email, password }
   */
  async register(name, email, password) {
    return apiFetch(`${AUTH_BASE}/register`, {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
  },

  /** Stores a fresh access+refresh pair (used after school creation). */
  persistTokens(accessToken, refreshToken) {
    if (typeof window === "undefined") return;
    if (accessToken) localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  },

  /** Persists the session user (merged with any existing session data). */
  persistUser(user) {
    if (typeof window === "undefined" || !user) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  },

  /**
   * POST /auth/register-school — SUPERADMIN-ONLY direct onboarding.
   * Creates a School + first Campus + first approved Admin and returns the
   * admin's temporary password. The superadmin session is NOT swapped.
   */
  async registerSchool(payload) {
    return apiFetch(`${AUTH_BASE}/register-school`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  /**
   * POST /auth/login — single shared endpoint for all roles.
   * body: { identifier (email or GR number), password, role }
   * role is Title Case ("Super Admin") or lowercase — normalized on the backend.
   */
  async login(identifier, password, role = "Super Admin") {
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
  },

  /** POST /auth/logout — revokes the refresh token, then clears local state. */
  async logout() {
    if (typeof window !== "undefined") {
      const refreshToken = localStorage.getItem(REFRESH_KEY);
      if (refreshToken) {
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
  },

  /** POST /auth/refresh — rotate the refresh token into a fresh pair. */
  async refresh() {
    const refreshToken =
      typeof window !== "undefined" ? localStorage.getItem(REFRESH_KEY) : null;
    if (!refreshToken) return { success: false, message: "No refresh token", data: null };
    const res = await apiFetch(`${AUTH_BASE}/refresh`, {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
    if (res.success && res.data) {
      if (typeof window !== "undefined") {
        localStorage.setItem(TOKEN_KEY, res.data.accessToken);
        localStorage.setItem(REFRESH_KEY, res.data.refreshToken);
        if (res.data.user) localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.user));
      }
    }
    return res;
  },

  /** POST /auth/change-password — replaces a temporary password. */
  async changePassword(currentPassword, newPassword) {
    const res = await apiFetch(`${AUTH_BASE}/change-password`, {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (res.success && res.data) {
      if (typeof window !== "undefined") {
        localStorage.setItem(TOKEN_KEY, res.data.accessToken);
        localStorage.setItem(REFRESH_KEY, res.data.refreshToken);
      }
    }
    return res;
  },

  /** POST /auth/forgot-password — issues a one-time reset OTP. */
  async forgotPassword(email) {
    return apiFetch(`${AUTH_BASE}/forgot-password`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  /** POST /auth/reset-password — OTP + new password, returns fresh tokens. */
  async resetPassword(email, otp, newPassword) {
    const res = await apiFetch(`${AUTH_BASE}/reset-password`, {
      method: "POST",
      body: JSON.stringify({ email, otp, newPassword }),
    });
    if (res.success && res.data) {
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data.user));
        localStorage.setItem(TOKEN_KEY, res.data.accessToken);
        localStorage.setItem(REFRESH_KEY, res.data.refreshToken);
      }
    }
    return res;
  },

  /** POST /auth/verify-otp — verify the registration OTP. */
  async verifyOtp(email, otp) {
    return apiFetch(`${AUTH_BASE}/verify-otp`, {
      method: "POST",
      body: JSON.stringify({ email, otp }),
    });
  },

  /** POST /auth/resend-otp — request a fresh OTP. */
  async resendOtp(email) {
    return apiFetch(`${AUTH_BASE}/resend-otp`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  /** GET /auth/me — current user + school + campus. */
  async getMe() {
    return apiFetch(`${AUTH_BASE}/me`);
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
