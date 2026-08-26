const dns = require("dns");
try {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
} catch (e) {}

require("dotenv").config();
const app = require("../src/app");

module.exports = app;
