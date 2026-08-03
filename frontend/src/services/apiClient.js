/**
 * Shared API client for the student/teacher frontend.
 * Mock services import `ok()` and `API_BASE_URL` from here today; when the backend
 * is ready, replace mock implementations with fetch(`${API_BASE_URL}/…`) in each
 * service file — the base URL comes from VITE_API_BASE_URL in .env.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api";

/** Builds a fully-qualified API path from the configured base URL. */
export function apiPath(path) {
  const base = API_BASE_URL.replace(/\/$/, "");
  const segment = path.replace(/^\//, "");
  return `${base}/${segment}`;
}

/** Simulates network latency so mock APIs feel real. */
export const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));

export const ok = async (data, message = "OK") => {
  await delay();
  return { success: true, data, message };
};
