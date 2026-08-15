const mongoose = require("mongoose");
const env = require("./env");
const logger = require("../utils/logger");

/**
 * Connects to MongoDB using the URI from env.
 *
 * Serverless-safe: on platforms like Vercel this runs once per cold start and
 * the same (cached) Mongoose connection is reused for every request on a warm
 * instance. `syncIndexes()` is an expensive round-trip to Mongo, so it runs
 * only ONCE per process — never on every request.
 */
let indexesSynced = false;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.mongoUri, {
      // Keep the connection attempt under Vercel's 10s function limit so a
      // slow/unreachable MongoDB returns a clean 503 instead of killing the
      // serverless function (FUNCTION_INVOCATION_FAILED).
      serverSelectionTimeoutMS: 8000,
    });
    logger.info(`MongoDB connected: ${conn.connection.host}`);

    // Guarantee the unique per-day attendance index (schoolId + campusId +
    // userId + date) so a student can be marked only once per day. If
    // duplicate rows already exist Mongo refuses to build the index — run
    // `node scripts/dedupAttendance.js` once to clean them, then restart.
    //
    // SERVERLESS: skip on Vercel — indexes already live in MongoDB and
    // re-running syncIndexes() on every cold start just adds latency (and can
    // fail on pre-existing duplicates). Run it via a persistent server or a
    // one-off script instead.
    if (!indexesSynced && process.env.VERCEL !== "1") {
      indexesSynced = true;
      try {
        const Attendance = require("../models/Attendance");
        const StaffAttendance = require("../models/StaffAttendance");
        await Promise.all([Attendance.syncIndexes(), StaffAttendance.syncIndexes()]);
        logger.info("Attendance unique-day indexes ensured");
      } catch (indexErr) {
        logger.warn(`Attendance index sync skipped (duplicates may exist): ${indexErr.message}`);
      }
    }

    return conn;
  } catch (error) {
    logger.error(`MongoDB connection failed: ${error.message}`);
    throw error;
  }
};

module.exports = connectDB;
