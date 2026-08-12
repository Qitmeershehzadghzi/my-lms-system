import { io } from "socket.io-client";
import { API_BASE_URL, TOKEN_KEY } from "./apiClient";

/**
 * Real-time socket client (Socket.io) for the student/teacher/parent portal.
 *
 * - Connects to the SAME origin as the REST API (base URL minus "/api").
 * - Authenticates with the stored access token via handshake auth.
 * - Singleton: one socket per browser tab, reused across the app.
 */

// http://localhost:5000/api  →  http://localhost:5000
const SOCKET_URL = API_BASE_URL.replace(/\/api\/?$/, "");

let socket = null;

export function getSocket() {
  if (socket) return socket;

  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;

  socket = io(SOCKET_URL, {
    autoConnect: false,
    transports: ["websocket", "polling"],
    auth: { token: token || "" },
  });

  return socket;
}

/** Re-applies the latest access token (called after refresh-token rotation). */
export function refreshSocketAuth() {
  if (!socket) return;
  const token = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
  socket.auth = { token: token || "" };
}

export function connectSocket() {
  const s = getSocket();
  refreshSocketAuth();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
