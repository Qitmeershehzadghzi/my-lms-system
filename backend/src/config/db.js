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
let cachedConnection = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedConnection) {
    return cachedConnection;
  }

  try {
    cachedConnection = mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });

    const conn = await cachedConnection;
    logger.info(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    cachedConnection = null;
    logger.error(`MongoDB connection failed: ${error.message}`);
    throw error;
  }
};

module.exports = connectDB;
