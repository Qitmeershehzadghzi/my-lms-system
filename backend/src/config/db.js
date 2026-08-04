const mongoose = require("mongoose");

let connectionPromise;

/**
 * Connect once per running process. On Vercel this connection is reused while
 * the serverless function stays warm; locally it is shared by the API server.
 */
async function connectDB() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not configured");
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
    }).catch((error) => { connectionPromise = null; throw error; });
  }
  return connectionPromise;
}

module.exports = connectDB;