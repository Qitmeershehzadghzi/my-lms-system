import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "./AuthContext";
import { connectSocket, disconnectSocket, refreshSocketAuth } from "@/services/socketClient";
import { homeForRole } from "@/utils/constants";

/**
 * RealtimeContext — one global Socket.io connection for the portal.
 *
 * - Connects automatically when a user is signed in, disconnects on sign-out.
 * - Shows a sonner toast for every incoming `message:new` (unless the user is
 *   already on the Messages page).
 * - Tracks a running unread count (used by the sidebar Messages badge).
 * - Exposes `subscribe(event, cb)` so any page can react to live events.
 */
const RealtimeContext = /*#__PURE__*/ createContext(undefined);

export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [connected, setConnected] = useState(false);
  const [unread, setUnread] = useState(0);
  const listenersRef = useRef(new Map());
  const onMessagesPageRef = useRef(false);

  // Keep the "am I on the messages page?" flag fresh for socket handlers.
  useEffect(() => {
    onMessagesPageRef.current = pathname.includes("/messages");
  }, [pathname]);

  const subscribe = useCallback((event, cb) => {
    if (!listenersRef.current.has(event)) listenersRef.current.set(event, new Set());
    listenersRef.current.get(event).add(cb);
    return () => {
      listenersRef.current.get(event)?.delete(cb);
    };
  }, []);

  const emitLocal = useCallback((event, payload) => {
    listenersRef.current.get(event)?.forEach((cb) => cb(payload));
  }, []);

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setConnected(false);
      return;
    }

    const socket = connectSocket();
    setConnected(socket.connected);

    const onConnect = () => {
      // Pick up any rotated access token before (re)connecting.
      refreshSocketAuth();
      setConnected(true);
    };
    const onDisconnect = () => setConnected(false);

    const onNewMessage = (msg) => {
      emitLocal("message:new", msg);
      const incoming =
        msg?.receiverId?.id === user.id || msg?.receiverId?._id?.toString() === user.id;
      if (incoming && !onMessagesPageRef.current) {
        setUnread((n) => n + 1);
        const senderName = msg?.senderId?.name || "Someone";
        toast(`New message from ${senderName}`, {
          description: msg?.body,
          action: {
            label: "Open",
            onClick: () => {
              const base = (homeForRole(user.role) || "/").replace(/\/$/, "");
              navigate(`${base}/messages`);
            },
          },
        });
      }
    };

    const onMessageRead = (payload) => emitLocal("message:read", payload);
    const onThreadRead = (payload) => emitLocal("thread:read", payload);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("message:new", onNewMessage);
    socket.on("message:read", onMessageRead);
    socket.on("thread:read", onThreadRead);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("message:new", onNewMessage);
      socket.off("message:read", onMessageRead);
      socket.off("thread:read", onThreadRead);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, navigate]);

  const clearUnread = useCallback(() => setUnread(0), []);

  return (
    <RealtimeContext.Provider
      value={{ connected, unread, clearUnread, subscribe, onMessagesPageRef }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error("useRealtime must be used within RealtimeProvider");
  return ctx;
}
