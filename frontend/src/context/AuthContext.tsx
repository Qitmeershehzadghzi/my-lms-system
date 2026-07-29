import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getStoredUser, login as apiLogin, logout as apiLogout, updateProfile as apiUpdateProfile } from "@/services/authApi";
import type { Role, User } from "@/utils/mockData";

/**
 * AuthContext – tracks the currently signed-in user and role.
 * Uses localStorage for persistence so refreshes keep the session.
 */
interface AuthContextValue {
  user: User | null;
  role: Role | null;
  loading: boolean;
  signIn: (email: string, password: string, role: Role) => Promise<boolean>;
  signOut: () => Promise<void>;
  updateUser: (patch: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getStoredUser());
    setLoading(false);
  }, []);

  const signIn = useCallback(async (email: string, password: string, role: Role) => {
    const res = await apiLogin(email, password, role);
    if (res.success && res.data) {
      setUser(res.data);
      return true;
    }
    return false;
  }, []);

  const signOut = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  const updateUser = useCallback(async (patch: Partial<User>) => {
    const res = await apiUpdateProfile(patch);
    if (res.success && res.data) setUser(res.data);
  }, []);

  return (
    <AuthContext.Provider value={{ user, role: user?.role ?? null, loading, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
