const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const env = require("./config/env");
const connectDB = require("./config/db");
const routes = require("./routes/index");
const notFound = require("./middlewares/notFound.middleware");
const errorHandler = require("./middlewares/error.middleware");

const app = express();

// Trust proxy for Vercel/reverse proxies (crucial for rate limiting and real client IPs)
app.set("trust proxy", 1);

/* ------------------------------------------------------------------ */
/*  Global middleware                                                  */
/* ------------------------------------------------------------------ */

// Security headers (allow cross-origin requests from frontend)
app.use(helmet({ crossOriginResourcePolicy: false }));

// Universal CORS & Preflight handler — runs FIRST before any other middleware
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, X-Requested-With, X-Tenant-School-Id, Accept, Origin, X-CSRF-Token, X-Api-Version"
  );
  res.setHeader("Access-Control-Max-Age", "86400");

  // Immediately respond to OPTIONS preflight without hitting DB or routers
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  next();
});

// Favicon handler — return 204 immediately (prevents browser favicon 404/500 noise)
app.get("/favicon.ico", (req, res) => res.status(204).end());
app.get("/favicon.png", (req, res) => res.status(204).end());

// Parse JSON + urlencoded request bodies. The verify callback stashes the raw
// body so webhook signature verification (HMAC over exact bytes) can work.
app.use(express.json({ verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use(express.urlencoded({ extended: true }));

// Request logging (development only).
if (env.nodeEnv === "development") {
  app.use(morgan("dev"));
}

/* ------------------------------------------------------------------ */
/*  Database connection middleware (Serverless & Persistent Safe)      */
/* ------------------------------------------------------------------ */
app.use(async (req, res, next) => {
  // Allow basic health check to respond even if DB is still connecting
  if (req.path === "/" || req.path === "/health") {
    return next();
  }

  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("[boot] Database connection error:", error);
    return res.status(503).json({
      success: false,
      data: null,
      message: `Database is unavailable: ${error.message}. Please verify MONGO_URI in Vercel Environment Variables and ensure MongoDB Atlas Network Access allows 0.0.0.0/0.`,
      errors: [],
    });
  }
});

/* ------------------------------------------------------------------ */
/*  Rate limiting                                                      */
/* ------------------------------------------------------------------ */

// Prevents brute-force login attempts: max 20 tries per IP per 15 minutes.
const limiterFor = (fallback) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: Number(process.env.AUTH_RATE_LIMIT) || fallback,
    message: { success: false, data: null, message: "Too many attempts, please try again later" },
  });

app.use("/api/auth/login", limiterFor(20));
app.use("/api/auth/register", limiterFor(20));
// OTP endpoints are public — rate-limited to prevent brute force / OTP spam.
app.use("/api/auth/verify-otp", limiterFor(20));
app.use("/api/auth/resend-otp", limiterFor(20));
// Password recovery + token rotation are public — brute-force protected.
app.use("/api/auth/forgot-password", limiterFor(20));
app.use("/api/auth/reset-password", limiterFor(20));
app.use("/api/auth/refresh", limiterFor(60)); // token-rotating SPAs refresh often
// Public QR-gate scans — rate-limited to stop scanner abuse.
app.use("/api/public", limiterFor(120));
// Payment provider webhooks — strict limit to contain replay/abuse attempts.
app.use("/api/webhooks", limiterFor(60));
// Biometric device pushes — generous cap for busy campuses.
app.use("/api/biometric/adms/push", limiterFor(600));

/* ------------------------------------------------------------------ */
/*  Routes                                                             */
/* ------------------------------------------------------------------ */

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "School Management System Backend API is active",
    timestamp: new Date().toISOString(),
    env: env.nodeEnv,
  });
});

// Health check — used by load balancers / uptime monitors.
app.get("/health", (req, res) => res.json({ success: true, message: "API is running" }));

app.use("/api", routes);

/* ------------------------------------------------------------------ */
/*  404 handler + centralized error handler (must be registered last)  */
/* ------------------------------------------------------------------ */
app.use(notFound);
app.use(errorHandler);

module.exports = app;
