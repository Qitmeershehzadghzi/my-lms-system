import { ok, type ApiResponse } from "./http";
import { demoAccounts, students, teachers, type User } from "@/utils/mockData";

const STORAGE_KEY = "jtm.auth.user";

/** Attempts to authenticate against mock accounts. */
export async function login(
  email: string,
  password: string,
  role: "student" | "teacher"
): Promise<ApiResponse<User | null>> {
  const acc = demoAccounts[role];
  const pool = role === "student" ? students : teachers;
  const user = pool.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? pool[0];

  if (email && password && (password === acc.password || password.length >= 4)) {
    if (typeof window !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    return ok(user, "Welcome back");
  }
  return { success: false, data: null, message: "Invalid credentials" };
}

export async function logout(): Promise<ApiResponse<null>> {
  if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
  return ok(null, "Signed out");
}

export function getStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export async function updateProfile(patch: Partial<User>): Promise<ApiResponse<User | null>> {
  const current = getStoredUser();
  if (!current) return { success: false, data: null, message: "Not signed in" };
  const updated = { ...current, ...patch };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return ok(updated, "Profile updated");
}
