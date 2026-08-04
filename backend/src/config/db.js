const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    
    // Mask password in URI for logging
    if (mongoUri) {
      const maskedUri = mongoUri.replace(/\/\/(.*):(.*)@/, "//***:***@");
      console.log(`Connecting to MongoDB with URI: ${maskedUri}`);
    } else {
      console.log("MONGO_URI is undefined");
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    console.error(error); // Log the full error for more context
    process.exit(1);
  }
};

module.exports = connectDB;
