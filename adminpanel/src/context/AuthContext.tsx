/**
 * AuthContext — holds the mock admin session and exposes login/logout.
 * Session is restored from localStorage after hydration.
 */
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { authApi, type AdminSession } from "@/services/authApi";

export interface AuthContextValue {
  admin: AdminSession | null;
  isAuthenticated: boolean;
  ready: boolean;
  login: (email: string, password: string) => Promise<AdminSession>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAdmin(authApi.getStoredSession());
    setReady(true);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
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
