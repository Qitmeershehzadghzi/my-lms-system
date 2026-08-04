require("dotenv").config();
const app = require("../src/app");
const connectDB = require("../src/config/db");

/** Vercel serverless handler: connects before Express handles a request. */
module.exports = async (req, res) => {
  try {
    await connectDB();
    return app(req, res);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return res.status(503).json({
      success: false,
      data: null,
      message: "Database is unavailable. Check the MongoDB connection settings.",
      errors: [],
    });
  }
};