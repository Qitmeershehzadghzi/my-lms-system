/**
 * Shared API client for the admin panel.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "https://my-lms-backend-psi.vercel.app/api";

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
  if (headers["Content-Type"] === null) {
    delete headers["Content-Type"];
  }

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
