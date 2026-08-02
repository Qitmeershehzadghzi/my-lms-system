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
  const logout = useCallback(async () => {
    await authApi.logout();
    setAdmin(null);
  }, []);
  const value = useMemo(
    () => ({ admin, isAuthenticated: !!admin, ready, login, logout }),
    [admin, ready, login, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
