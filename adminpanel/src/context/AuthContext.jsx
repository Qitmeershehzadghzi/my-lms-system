/**
 * AuthContext — holds the backend-authenticated admin session and exposes
 * login/logout/registerSchool/changePassword. Session is restored from
 * localStorage after hydration.
 *
 * The stored `admin` is ALWAYS the backend publicUser object (the login
 * response carries { accessToken, refreshToken, user, pending,
 * mustChangePassword }) — never the whole response.
 */
import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "@/services/authApi";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const session = authApi.getStoredSession();
    setAdmin(session);
    setReady(true);

    if (session) {
      void authApi.getMe().then((res) => {
        if (res?.success && res.data) {
          authApi.persistUser(res.data);
          setAdmin(res.data);
        }
      });
    }
  }, []);

  const login = useCallback(async (identifier, password, role = "Super Admin") => {
    const res = await authApi.login(identifier, password, role);
    if (res.success && res.data) setAdmin(res.data.user);
    return res;
  }, []);

  const registerSchool = useCallback(async (payload) => {
    // Keep the acting superadmin session — do not switch to the new school admin.
    return authApi.registerSchool(payload);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setAdmin(null);
  }, []);

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      const res = await authApi.changePassword(currentPassword, newPassword);
      if (res.success) {
        setAdmin((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
      }
      return res;
    },
    [],
  );

  /** Re-reads the persisted user (used after reset-password auto-login). */
  const hydrate = useCallback(() => {
    setAdmin(authApi.getStoredSession());
  }, []);

  const role = admin?.role ?? null;

  const value = useMemo(
    () => ({
      admin,
      role,
      isAuthenticated: !!admin,
      ready,
      mustChangePassword: admin?.mustChangePassword ?? false,
      pending: admin?.approvalStatus === "pending",
      login,
      registerSchool,
      logout,
      changePassword,
      hydrate,
    }),
    [admin, role, ready, login, registerSchool, logout, changePassword, hydrate],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
