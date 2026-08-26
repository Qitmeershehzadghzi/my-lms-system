import axios from "axios";

/**
 * Shared API client for the student/teacher/parent portal — built on AXIOS.
 *
 * - Base URL comes from VITE_API_BASE_URL only (falls back to localhost for
 *   local development — no other hardcoded URLs anywhere).
 * - A request interceptor injects the Bearer access token from localStorage.
 * - A response interceptor normalizes every result to the backend envelope
 *   { success, data, message } — errors RESOLVE instead of rejecting, so no
 *   caller needs try/catch.
 * - On a 401 it performs a single-flight refresh-token rotation and retries
 *   the original request once. If refresh fails the session is cleared and
 *   the user is sent back to /login (auto-logout).
 */

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api";

export const TOKEN_KEY = "lms.auth.token";
export const REFRESH_KEY = "lms.auth.refresh";

/** Builds a fully-qualified API path from the configured base URL. */
export function apiPath(path) {
  const base = API_BASE_URL.replace(/\/$/, "");
  const segment = path.replace(/^\//, "");
  return `${base}/${segment}`;
}

/** The configured axios instance (base URL + auth header + refresh logic). */
export const api = axios.create({ baseURL: API_BASE_URL });

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

api.interceptors.request.use((config) => {
  if (typeof window === "undefined") return config;
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // FormData must keep the browser-generated boundary — drop any preset type.
  if (config.data instanceof FormData) delete config.headers["Content-Type"];
  return config;
});

let refreshPromise = null;

/** Rotates the refresh token into a fresh access+refresh pair (bare axios —
 *  deliberately not the interceptor-equipped instance, to avoid recursion). */
async function tryRefresh() {
  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) throw new Error("No refresh token available");
  const res = await axios.post(apiPath("/auth/refresh"), { refreshToken });
  const data = res.data;
  if (!data?.success) throw new Error(data?.message || "Refresh failed");
  localStorage.setItem(TOKEN_KEY, data.data.accessToken);
  localStorage.setItem(REFRESH_KEY, data.data.refreshToken);
  return data.data.accessToken;
}

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const { response, config } = error;

    // Network / CORS failures surface as request errors (no response).
    if (!response) {
      return { success: false, message: error.message || "Network error", data: null };
    }

    const url = config?.url || "";
    const isAuthPath = url.includes("/auth/login") || url.includes("/auth/refresh");
    const hasRefreshToken = typeof window !== "undefined" && Boolean(localStorage.getItem(REFRESH_KEY));

    if (response.status === 401 && !isAuthPath && !config?._retried && hasRefreshToken) {
      config._retried = true;
      try {
        if (!refreshPromise) {
          refreshPromise = tryRefresh().finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        const token = localStorage.getItem(TOKEN_KEY);
        if (token) config.headers.Authorization = `Bearer ${token}`;
        const retry = await api.request(config); // success path → envelope already
        return retry;
      } catch {
        clearSession();
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
        return { success: false, message: "Session expired. Please sign in again.", data: null };
      }
    }

    return {
      success: false,
      message: response.data?.message || "An error occurred",
      data: null,
    };
  },
);

/**
 * apiFetch — drop-in replacement for the old native-fetch wrapper. Callers
 * keep passing { method, body, headers } and always receive
 * { success, data, message }.
 */
export async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const data = options.body;
  if (data && !(data instanceof FormData)) {
    if (!headers["Content-Type"]) headers["Content-Type"] = "application/json";
  } else if (data instanceof FormData) {
    delete headers["Content-Type"];
  }

  const config = {
    method: options.method || "GET",
    url: path,
    data,
    headers,
    responseType: options.responseType || "json",
  };

  try {
    return await api.request(config);
  } catch (e) {
    // Safety net — the response interceptor normally handles this.
    return {
      success: false,
      message: e?.response?.data?.message || e?.message || "Network error",
      data: null,
    };
  }
}
