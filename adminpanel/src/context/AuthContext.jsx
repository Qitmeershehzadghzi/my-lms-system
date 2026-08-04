/**
 * AuthContext — holds the mock admin session and exposes login/logout.
 * Session is restored from localStorage after hydration.
 */
import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "@/services/authApi";
export const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setAdmin(authApi.getStoredSession());
    setReady(true);
  }, []);
  const login = useCallback(async (email, password, role = "Super Admin") => {
    const res = await authApi.login(email, password, role);
    setAdmin(res.data);
    return res.data;
  }, []);
  const registerSchool = useCallback(async (payload) => {
    const res = await authApi.registerSchool(payload);
    const admin = res.success ? res.data?.user ?? null : null;
    setAdmin(admin);
    return res;
  }, []);  const logout = useCallback(async () => {
    await authApi.logout();
    setAdmin(null);
  }, []);
  const value = useMemo(
    () => ({ admin, isAuthenticated: !!admin, ready, login, registerSchool, logout }),
    [admin, ready, login, registerSchool, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
