const express = require("express");
const router = express.Router();
const {
  getStaff,
  getStaffAttendance,
  getLeaveRequests,
  createLeave,
  setLeaveStatus,
} = require("../controllers/staff.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/", protect, restrictTo("admin", "principal", "superadmin"), getStaff);
router.get("/attendance", protect, restrictTo("admin", "principal", "superadmin"), getStaffAttendance);
router.get("/leave", protect, restrictTo("admin", "principal", "superadmin", "teacher", "staff"), getLeaveRequests);
router.post("/leave", protect, restrictTo("teacher", "staff", "admin", "principal"), createLeave);
router.put("/leave/:id", protect, restrictTo("admin", "principal", "superadmin"), setLeaveStatus);

module.exports = router;
