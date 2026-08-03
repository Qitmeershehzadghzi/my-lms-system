/**
 * Shared API client for the student/teacher frontend.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api";

/** Builds a fully-qualified API path from the configured base URL. */
export function apiPath(path) {
  const base = API_BASE_URL.replace(/\/$/, "");
  const segment = path.replace(/^\//, "");
  return `${base}/${segment}`;
}

export async function apiFetch(path, options = {}) {
  const url = apiPath(path);
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (typeof window !== "undefined") {
    try {
      const token = localStorage.getItem("lms.auth.token");
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // ignore
    }
  }

  const res = await fetch(url, { ...options, headers });
  let data;
  try {
    data = await res.json();
  } catch (e) {
    return { success: false, message: "Invalid JSON response from server" };
  }
  
  if (!res.ok) {
    return { success: false, message: data.message || "An error occurred", data: null };
  }

  return data;
}

/** Legacy mock helper, keep for now until all services migrate */
export const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));
export const ok = async (data, message = "OK") => {
  await delay();
  return { success: true, data, message };
};
