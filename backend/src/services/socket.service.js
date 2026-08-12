const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const logger = require("../utils/logger");

/**
 * SOCKET SERVICE — real-time notifications via Socket.io.
 *
 * - `initSocketServer(httpServer)` attaches Socket.io to the SAME http server
 *   as the Express app (server.js). The smoke test boots `app.listen(0)`
 *   directly, so it is never affected.
 * - Every socket is authenticated with the SAME Bearer JWT as the REST API
 *   (passed via `handshake.auth.token`) and joined to a private per-user room
 *   `user:{id}`. Only the owner can ever receive events for that room.
 * - `emitToUser(userId, event, payload)` is a safe no-op before init (e.g.
 *   during tests) — controllers never crash when the socket layer is off.
 */

let io = null;

const initSocketServer = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins.includes("*") ? true : env.corsOrigins,
      methods: ["GET", "POST"],
    },
  });

  // Verify the handshake JWT — reject unauthenticated sockets outright.
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Unauthorized — token missing"));
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      if (!decoded?.id) return next(new Error("Unauthorized — invalid token"));
      socket.user = decoded;
      next();
    } catch {
      next(new Error("Unauthorized — invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);
    logger.info(`[socket] connected user ${userId}`);

    socket.on("disconnect", () => {
      logger.info(`[socket] disconnected user ${userId}`);
    });
  });

  return io;
};

/** The live Socket.io server instance (null before init). */
const getIO = () => io;

/** Emits an event to a single user's private room. Safe no-op when offline. */
const emitToUser = (userId, event, payload) => {
  if (!io || !userId) return;
  io.to(`user:${userId}`).emit(event, payload);
};

module.exports = { initSocketServer, getIO, emitToUser };
