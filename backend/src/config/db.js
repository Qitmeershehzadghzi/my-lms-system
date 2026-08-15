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
      serverSelectionTimeoutMS: 15000,
    });
    logger.info(`MongoDB connected: ${conn.connection.host}`);

    // Guarantee the unique per-day attendance index (schoolId + campusId +
    // userId + date) so a student can be marked only once per day. If
    // duplicate rows already exist Mongo refuses to build the index — run
    // `node scripts/dedupAttendance.js` once to clean them, then restart.
    if (!indexesSynced) {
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
