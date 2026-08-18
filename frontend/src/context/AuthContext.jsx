import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getStoredUser,
  getMe,
  login as apiLogin,
  logout as apiLogout,
  updateProfile as apiUpdateProfile,
  changePassword as apiChangePassword,
} from "@/services/authApi";

/**
 * AuthContext — tracks the currently signed-in user and role.
 */
const AuthContext = /*#__PURE__*/ createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = getStoredUser();
    setUser(stored);
    setLoading(false);

    if (stored) {
      void getMe().then((res) => {
        if (res?.success && res.data) {
          setUser(res.data);
          try {
            localStorage.setItem("lms.auth.user", JSON.stringify(res.data));
          } catch {
            // Storage may be unavailable (private mode) — non-fatal.
          }
        }
      });
    }
  }, []);

  const signIn = useCallback(async (identifier, password, role) => {
    const res = await apiLogin(identifier, password, role);
    if (res.success && res.data) {
      setUser(res.data.user);
      return res;
    }
    return res;
  }, []);

  const signOut = useCallback(async () => {
    await apiLogout();
    setUser(null);
  }, []);

  /** Re-reads the persisted user (used after reset-password auto-login). */
  const hydrate = useCallback(() => {
    setUser(getStoredUser());
  }, []);

  const updateUser = useCallback(async (patch) => {
    const res = await apiUpdateProfile(patch);
    if (res.success && res.data) setUser(res.data);
    return res;
  }, []);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const res = await apiChangePassword(currentPassword, newPassword);
    if (res.success) {
      setUser((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
    }
    return res;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role ?? null,
        loading,
        mustChangePassword: user?.mustChangePassword ?? false,
        pending: user?.approvalStatus === "pending",
        signIn,
        signOut,
        updateUser,
        changePassword,
        hydrate,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
