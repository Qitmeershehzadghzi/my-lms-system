const express = require("express");
const router = express.Router();
const { getOverview } = require("../controllers/reports.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/overview", protect, restrictTo("admin", "principal", "superadmin"), getOverview);

module.exports = router;
