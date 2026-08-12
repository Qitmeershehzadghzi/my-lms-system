const app = require("./src/app");
const http = require("http");
const connectDB = require("./src/config/db");
const env = require("./src/config/env");
const logger = require("./src/utils/logger");
const { initSocketServer } = require("./src/services/socket.service");
const dns = require("dns");
dns.setServers(["8.8.8.8", "8.8.4.4"]);
const startServer = async () => {
  await connectDB();

  const server = http.createServer(app);

  // Attach real-time notifications to the SAME http server.
  initSocketServer(server);

  server.listen(env.port, () => {
    logger.info(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
  });

  // Graceful shutdown.
  const shutdown = () => {
    logger.info("Shutting down…");
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
};

startServer();
