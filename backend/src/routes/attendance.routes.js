const express = require("express");
const router = express.Router();
const attendanceController = require("../controllers/attendance.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.post("/scan", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.scanAttendance);
router.post("/batch", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.markBatchAttendance);
router.get("/class/:classId", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getClassAttendance);
router.get("/my", attendanceController.getMyAttendance);
router.get("/child/:studentId", attendanceController.getChildAttendance);
router.get("/reports", allowRoles("superadmin", "admin", "principal", "teacher"), attendanceController.getAttendanceReports);

module.exports = router;
