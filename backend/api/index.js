require("dotenv").config();
console.log("[boot] dotenv loaded");

// Load the app + db connector AFTER dotenv so env vars are present.
const app = require("../src/app");
console.log("[boot] express app loaded");

const connectDB = require("../src/config/db");
console.log("[boot] db connector loaded");

/**
 * Vercel serverless handler.
 *
 * - Connects to MongoDB before handing the request to Express.
 * - Any boot / connection failure returns a clean JSON error (never a blank
 *   serverless crash) so the cause is visible in the response AND the logs.
 */
module.exports = async (req, res) => {
  try {
    await connectDB();
  } catch (error) {
    console.error("[boot] MongoDB connection failed:", error);
    return res.status(503).json({
      success: false,
      data: null,
      message: `Database is unavailable: ${error.message}. Check the MONGO_URI env var.`,
      errors: [],
    });
  }

  try {
    return app(req, res);
  } catch (error) {
    // Synchronous throw while handling the request (Express routes through
    // the central error handler, so this is a last-resort safety net).
    console.error("[request] unhandled error:", error);
    if (res.headersSent) return;
    return res.status(500).json({
      success: false,
      data: null,
      message: error.message || "Internal Server Error",
      errors: [],
    });
  }
};
