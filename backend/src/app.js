const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const routes = require("./routes/index");
const notFound = require("./middlewares/notFound.middleware");
const errorHandler = require("./middlewares/error.middleware");

const app = express();

app.use(helmet());

const allowedOrigins = [process.env.CORS_ORIGIN_FRONTEND, process.env.CORS_ORIGIN_ADMIN].filter(Boolean);
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : "*" }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { success: false, message: "Too many attempts, please try again later" },
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register-school", rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: { success: false, message: "Too many signup attempts, please try again later" } }));

app.get("/health", (req, res) => res.json({ success: true, message: "API is running" }));
app.get("/", (req, res) => res.json({ success: true, message: "LMS API is running", health: "/health", api: "/api" }));

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
