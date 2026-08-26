import axios from "axios";

/**
 * Shared API client for the admin panel — built on AXIOS.
 */

export const API_BASE_URL =
  typeof window !== "undefined" && window.location.origin.includes("localhost")
    ? (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api")
    : "/api";

export const TOKEN_KEY = "lms.auth.token";
export const REFRESH_KEY = "lms.auth.refresh";

export function apiPath(path) {
  const base = API_BASE_URL.replace(/\/$/, "");
  const segment = path.replace(/^\//, "");
  return `${base}/${segment}`;
}

export const api = axios.create({ baseURL: API_BASE_URL });

function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem("school.admin.session");
  localStorage.removeItem("active_school");
}

api.interceptors.request.use((config) => {
  if (typeof window === "undefined") return config;
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;

  const activeSchoolStr = localStorage.getItem("active_school");
  if (activeSchoolStr) {
    try {
      const activeSchool = JSON.parse(activeSchoolStr);
      const sId = activeSchool?.id || activeSchool?._id;
      if (sId) {
        config.headers["X-Tenant-School-Id"] = sId;
      }
    } catch {
      // Ignore malformed stored school selection.
    }
  } else {
    const sessionStr = localStorage.getItem("school.admin.session");
    if (sessionStr) {
      try {
        const session = JSON.parse(sessionStr);
        const sId = session?.schoolId || session?.school?.id || session?.school?._id;
        if (sId) {
          config.headers["X-Tenant-School-Id"] = sId;
        }
      } catch {}
    }
  }

  if (config.data instanceof FormData) delete config.headers["Content-Type"];
  return config;
});

let refreshPromise = null;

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
        const retry = await api.request(config);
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
    return {
      success: false,
      message: e?.response?.data?.message || e?.message || "Network error",
      data: null,
    };
  }
}
