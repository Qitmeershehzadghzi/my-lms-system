const env = require("../config/env");

/**
 * Centralised error handler — every thrown ApiError / rejected promise lands
 * here. Handles common Mongoose errors so the API always returns the standard
 * shape: { success: false, data: null, message }.
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  // Mongoose: invalid ObjectId
  if (err.name === "CastError") {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }
  // Mongoose: duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || "field";
    message = `A record with this ${field} already exists`;
  }
  // Mongoose: validation
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(", ");
  }
  // JWT errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Invalid or expired token";
  }

  if (env.nodeEnv === "development" && statusCode >= 500) {
    console.error(err);
  }

  res.status(statusCode).json({ success: false, data: null, message });
};

module.exports = errorHandler;
