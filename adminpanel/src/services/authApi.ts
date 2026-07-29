/** Mock auth service — any credentials succeed. Session persists in localStorage. */
import { ok, type ApiResponse } from "./apiClient";

export interface AdminSession {
  id: string;
  name: string;
  email: string;
  role: string;
}

const STORAGE_KEY = "jtm.admin.session";

export const authApi = {
  async login(email: string, _password: string): Promise<ApiResponse<AdminSession>> {
    const session: AdminSession = {
      id: "u1",
      name: "Institute Admin",
      email: email || "admin@jamiatulmadinah.edu",
      role: "Super Admin",
    };
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    return ok(session, "Signed in successfully", 600);
  },

  async logout(): Promise<ApiResponse<null>> {
    if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
    return ok(null, "Signed out", 100);
  },

  /** Synchronous read used on hydration to restore an existing session. */
  getStoredSession(): AdminSession | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AdminSession) : null;
    } catch {
      return null;
    }
  },
};
