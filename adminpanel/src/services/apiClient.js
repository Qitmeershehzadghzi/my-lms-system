/**
 * Shared API client for the admin panel.
 * Mock services import `ok()` and `apiPath()` from here today; when the backend
 * is ready, replace mock implementations with fetch(apiPath('/…')) in each service
 * file — the base URL comes from VITE_API_BASE_URL in .env.
 */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api";
/** Builds a fully-qualified API path from the configured base URL. */
export function apiPath(path) {
  const base = API_BASE_URL.replace(/\/$/, "");
  const segment = path.replace(/^\//, "");
  return `${base}/${segment}`;
}
/** Simulated network latency. */
export const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms));
export async function ok(data, message = "OK", ms) {
  await delay(ms);
  return { success: true, data, message };
}
