import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  connectSocket,
  disconnectSocket,
  refreshSocketAuth,
} from "@/services/socketClient";
import { homeForRole } from "@/utils/constants";

const RealtimeContext = createContext(null);

/**
 * RealtimeProvider — owns the Socket.io connection and fans socket events out
 * to subscribed components. Also tracks the global unread-message count shown
 * in the sidebar, and raises a toast when a new message arrives while the user
 * is not on the messages page.
 */
export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [connected, setConnected] = useState(false);
  const [unread, setUnread] = useState(0);
  const subscriptions = useRef(new Map());
  const onMessagesPageRef = useRef(false);

  useEffect(() => {
    onMessagesPageRef.current = pathname.includes("/messages");
  }, [pathname]);

  const subscribe = useCallback((event, handler) => {
    if (!subscriptions.current.has(event)) {
      subscriptions.current.set(event, new Set());
    }
    subscriptions.current.get(event).add(handler);
    return () => subscriptions.current.get(event)?.delete(handler);
  }, []);

  const emit = useCallback((event, payload) => {
    subscriptions.current.get(event)?.forEach((handler) => handler(payload));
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
      refreshSocketAuth();
      setConnected(true);
    };
    const onDisconnect = () => setConnected(false);
    const onMessageNew = (data) => {
      emit("message:new", data);
      if (
        (data?.receiverId?.id === user.id ||
          data?.receiverId?._id?.toString() === user.id) &&
        !onMessagesPageRef.current
      ) {
        setUnread((count) => count + 1);
        toast(`New message from ${data?.senderId?.name || "Someone"}`, {
          description: data?.body,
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
    const onMessageRead = (data) => emit("message:read", data);
    const onThreadRead = (data) => emit("thread:read", data);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("message:new", onMessageNew);
    socket.on("message:read", onMessageRead);
    socket.on("thread:read", onThreadRead);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("message:new", onMessageNew);
      socket.off("message:read", onMessageRead);
      socket.off("thread:read", onThreadRead);
    };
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
