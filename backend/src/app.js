const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const env = require("./config/env");
const routes = require("./routes/index");
const notFound = require("./middlewares/notFound.middleware");
const errorHandler = require("./middlewares/error.middleware");

const app = express();

/* ------------------------------------------------------------------ */
/*  Global middleware                                                  */
/* ------------------------------------------------------------------ */

// Security headers (HSTS, X-Frame-Options, CSP, etc.)
app.use(helmet());

// CORS — allow ALL origins so any frontend/admin panel can access the API.
// origin: true reflects the request's Origin header back, which works for
// credentialed requests unlike the bare "*" wildcard.
const corsOptions = {
  origin: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));
// Handle OPTIONS preflight for every route before any other middleware.
app.options("*", cors(corsOptions));

// Parse JSON + urlencoded request bodies.
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging (development only).
if (env.nodeEnv === "development") {
  app.use(morgan("dev"));
}

/* ------------------------------------------------------------------ */
/*  Rate limiting                                                      */
/* ------------------------------------------------------------------ */

// Prevents brute-force login attempts: max 20 tries per IP per 15 minutes.
// The limit is configurable so the smoke test (which performs many logins in
// one run) can raise it without touching production defaults.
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

/* ------------------------------------------------------------------ */
/*  Routes                                                             */
/* ------------------------------------------------------------------ */

// Health check — used by load balancers / uptime monitors.
app.get("/health", (req, res) => res.json({ success: true, message: "API is running" }));

app.use("/api", routes);

/* ------------------------------------------------------------------ */
/*  404 handler + centralized error handler (must be registered last)  */
/* ------------------------------------------------------------------ */
app.use(notFound);
app.use(errorHandler);

module.exports = app;
