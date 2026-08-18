import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { authApi } from "@/services/authApi";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [ready, setReady] = useState(false);
  const [activeSchool, setActiveSchool] = useState(null);

  useEffect(() => {
    const session = authApi.getStoredSession();
    setAdmin(session);

    const storedSchool = localStorage.getItem("active_school");
    if (storedSchool) {
      try {
        setActiveSchool(JSON.parse(storedSchool));
      } catch {
        // Ignore malformed stored school selection.
      }
    }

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

  const selectSchool = useCallback((school) => {
    if (!school) {
      localStorage.removeItem("active_school");
      setActiveSchool(null);
    } else {
      localStorage.setItem("active_school", JSON.stringify(school));
      setActiveSchool(school);
    }
  }, []);

  const clearActiveSchool = useCallback(() => {
    localStorage.removeItem("active_school");
    setActiveSchool(null);
  }, []);

  const login = useCallback(
    async (identifier, password, role = "Super Admin") => {
      const res = await authApi.login(identifier, password, role);
      if (res.success && res.data) {
        setAdmin(res.data.user);
        if (res.data.user?.school) {
          selectSchool(res.data.user.school);
        } else {
          clearActiveSchool();
        }
      }
      return res;
    },
    [selectSchool, clearActiveSchool],
  );

  const registerSchool = useCallback(async (payload) => {
    return authApi.registerSchool(payload);
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    clearActiveSchool();
    setAdmin(null);
  }, [clearActiveSchool]);

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const res = await authApi.changePassword(currentPassword, newPassword);
    if (res.success) {
      setAdmin((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
    }
    return res;
  }, []);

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
      activeSchool,
      selectSchool,
      clearActiveSchool,
      mustChangePassword: admin?.mustChangePassword ?? false,
      pending: admin?.approvalStatus === "pending",
      login,
      registerSchool,
      logout,
      changePassword,
      hydrate,
    }),
    [
      admin,
      role,
      ready,
      activeSchool,
      selectSchool,
      clearActiveSchool,
      login,
      registerSchool,
      logout,
      changePassword,
      hydrate,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
