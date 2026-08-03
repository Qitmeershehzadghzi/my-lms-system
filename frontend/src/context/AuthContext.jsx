import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getStoredUser,
  login as apiLogin,
  logout as apiLogout,
  updateProfile as apiUpdateProfile,
} from "@/services/authApi";

/**
 * AuthContext – tracks the currently signed-in user and role.
 * Uses localStorage for persistence so refreshes keep the session.
 */ import { jsxDEV as _jsxDEV } from "react/jsx-dev-runtime";

const AuthContext = /*#__PURE__*/ createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getStoredUser());
    setLoading(false);
  }, []);

  const signIn = useCallback(async (email, password, role) => {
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

  const updateUser = useCallback(async (patch) => {
    const res = await apiUpdateProfile(patch);
    if (res.success && res.data) setUser(res.data);
  }, []);

  return (
    /*#__PURE__*/
    _jsxDEV(
      AuthContext.Provider,
      {
        value: { user, role: user?.role ?? null, loading, signIn, signOut, updateUser },
        children: children,
      },
      void 0,
      false,
    )
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
