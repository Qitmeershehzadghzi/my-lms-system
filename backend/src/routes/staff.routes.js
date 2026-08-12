const express = require("express");
const router = express.Router();
const staffController = require("../controllers/staff.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", allowRoles("superadmin", "admin", "principal", "teacher"), staffController.getStaffMembers);
router.get("/attendance", allowRoles("superadmin", "admin", "principal"), staffController.getStaffAttendance);
router.post("/attendance", allowRoles("superadmin", "admin", "principal"), staffController.markStaffAttendance);

router.get("/leave", staffController.getStaffLeaves);
router.post("/leave", staffController.applyStaffLeave);
router.put("/leave/:id/status", allowRoles("superadmin", "admin", "principal"), staffController.updateLeaveStatus);

module.exports = router;
