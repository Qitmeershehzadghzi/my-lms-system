const express = require("express");
const router = express.Router();
const {
  forUser,
  forClassOnDate,
  markBatch,
  markAttendance,
  getRecords,
  getDashboardStats,
  getWeeklyTrend,
  getClassComparison,
  getStatusBreakdown,
  getRecentActivity,
} = require("../controllers/attendance.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

// frontend contract
router.get("/for-user/:userId", protect, forUser);
router.get("/for-class-on-date", protect, forClassOnDate);
router.post("/mark-batch", protect, restrictTo("teacher", "admin", "principal"), markBatch);

// admin-panel contract
router.post("/scan", protect, restrictTo("admin", "principal", "superadmin"), markAttendance);
router.get("/records", protect, restrictTo("admin", "principal", "superadmin"), getRecords);
router.get("/dashboard-stats", protect, restrictTo("admin", "principal", "superadmin"), getDashboardStats);
router.get("/weekly-trend", protect, restrictTo("admin", "principal", "superadmin"), getWeeklyTrend);
router.get("/class-comparison", protect, restrictTo("admin", "principal", "superadmin"), getClassComparison);
router.get("/status-breakdown", protect, restrictTo("admin", "principal", "superadmin"), getStatusBreakdown);
router.get("/recent-activity", protect, restrictTo("admin", "principal", "superadmin"), getRecentActivity);

module.exports = router;
