require("dotenv").config();
const app = require("./src/app");
const connectDB = require("./src/config/db");
const port = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(port, () => console.log(`API listening on port ${port}`)))
  .catch((error) => { console.error("MongoDB connection failed:", error.message); process.exit(1); });