require("dotenv").config();
const app = require("./src/app");
const connectDB = require("./src/config/db");
const dns = require("dns");
dns.setServers(["8.8.8.8","0.0.0.0"]);
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});
