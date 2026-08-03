/** Mock auth service — any credentials succeed. Session persists in localStorage. */
import { apiPath, ok } from "./apiClient";
const AUTH_BASE = apiPath("/auth");
const STORAGE_KEY = "school.admin.session";
const ROLE_DEFAULTS = {
  "Super Admin": {
    id: "u1",
    name: "Daniel Wright",
    email: "superadmin@school.edu",
    role: "Super Admin",
  },
  Admin: { id: "u2", name: "Priya Sharma", email: "admin@school.edu", role: "Admin" },
  Principal: { id: "u3", name: "Marcus Lee", email: "principal@school.edu", role: "Principal" },
};
export const authApi = {
  async login(email, _password, role = "Super Admin") {
    const session = {
      ...(ROLE_DEFAULTS[role] ?? ROLE_DEFAULTS["Super Admin"]),
      email: email || ROLE_DEFAULTS[role]?.email || "superadmin@school.edu",
    };
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    return ok(session, `Signed in as ${role}`, 600);
  },
  async logout() {
    if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
    return ok(null, "Signed out", 100);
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
