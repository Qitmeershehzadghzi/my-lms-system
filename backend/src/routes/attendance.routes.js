const express = require("express");
const router = express.Router();
const attendanceController = require("../controllers/attendance.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.post("/scan", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.scanAttendance);
router.post("/batch", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.markBatchAttendance);
router.post("/send-absent-alerts", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.sendAbsentAlerts);
router.get("/class/:classId", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getClassAttendance);
router.get("/my", attendanceController.getMyAttendance);
router.get("/child/:studentId", attendanceController.getChildAttendance);
router.get("/reports", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getAttendanceReports);

// Dashboard analytics (attendance cards, trends, breakdowns, activity feed).
router.get("/dashboard-stats", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getDashboardStats);
router.get("/weekly-trend", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getWeeklyTrend);
router.get("/class-comparison", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getClassComparison);
router.get("/status-breakdown", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getStatusBreakdown);
router.get("/recent-activity", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getRecentActivity);

// Portal — user-scoped attendance history.
router.get("/for-user/:userId", allowRoles("superadmin", "admin", "principal", "teacher", "student", "parent"), attendanceController.getForUserAttendance);

// Dispatch WhatsApp absence alerts to parents of absent students (existing
// notification workflow — no second system).
router.post("/send-absent-alerts", allowRoles("superadmin", "admin", "principal"), attendanceController.sendAbsentAlerts);

module.exports = router;
