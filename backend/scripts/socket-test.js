/**
 * One-off socket integration check — verifies the Socket.io service:
 *   1. Rejects an unauthenticated / bad-token handshake.
 *   2. Accepts a valid JWT and joins the per-user room.
 *   3. emitToUser() delivers events ONLY to the targeted user's room.
 *
 * Run: node scripts/socket-test.js   (from backend/)
 */
const http = require("http");
const jwt = require("jsonwebtoken");
const { initSocketServer, emitToUser } = require("../src/services/socket.service");
const env = require("../src/config/env");

// socket.io-client is installed in the frontend workspace; resolve it from there.
const { io: Client } = require("../../frontend/node_modules/socket.io-client");

const port = 5998;
const validUser = { id: "64b00000000000000000000a", role: "parent", schoolId: "64b00000000000000000000b" };
const otherUser = { id: "64b00000000000000000000c", role: "teacher", schoolId: "64b00000000000000000000b" };

const token = jwt.sign(validUser, env.jwtSecret, { expiresIn: "1h" });
const badToken = "not.a.jwt";

const server = http.createServer((req, res) => res.end("ok"));
initSocketServer(server);
server.listen(port);

const url = `http://localhost:${port}`;
let passed = 0;
let failed = 0;
const ok = (name, cond, extra = "") => {
  if (cond) {
    passed++;
    console.log(`  ✅ ${name}${extra ? ` (${extra})` : ""}`);
  } else {
    failed++;
    console.log(`  ❌ ${name}${extra ? ` (${extra})` : ""}`);
  }
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  console.log("1) Bad-token handshake must be rejected:");
  const bad = Client(url, { auth: { token: badToken }, transports: ["websocket"] });
  const badError = await new Promise((resolve) => {
    bad.on("connect_error", (e) => resolve(e.message));
    bad.on("connect", () => resolve(null));
  });
  ok("bad token rejected", !!badError, badError || "connected?!");
  bad.close();

  console.log("2) Valid token connects + room routing:");
  const a = Client(url, { auth: { token }, transports: ["websocket"] });
  const b = Client(url, {
    auth: { token: jwt.sign(otherUser, env.jwtSecret, { expiresIn: "1h" }) },
    transports: ["websocket"],
  });

  await new Promise((res, rej) => {
    a.on("connect", res);
    a.on("connect_error", rej);
  });
  await new Promise((res, rej) => {
    b.on("connect", res);
    b.on("connect_error", rej);
  });
  ok("user A connected", a.connected);
  ok("user B connected", b.connected);

  const gotA = new Promise((res) => a.once("ping", res));
  const gotB = new Promise((res) => b.once("ping", res));

  emitToUser(validUser.id, "ping", { hello: "only-for-A" });
  const aPayload = await Promise.race([gotA, wait(1500).then(() => null)]);
  const bGot = await Promise.race([
    gotB.then(() => true),
    wait(800).then(() => false),
  ]);

  ok("event delivered to user A's room", aPayload?.hello === "only-for-A");
  ok("event NOT delivered to user B", bGot === false);

  a.close();
  b.close();
  server.close();

  console.log(`\nSocket test: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error("Socket test crashed:", e);
  process.exit(1);
});
