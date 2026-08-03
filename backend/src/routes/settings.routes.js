const express = require("express");
const router = express.Router();
const {
  getProfile,
  updateProfile,
  getAdmins,
  addAdmin,
  removeAdmin,
  getAcademicYears,
  createAcademicYear,
  setCurrentYear,
} = require("../controllers/settings.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/profile", protect, getProfile);
router.put("/profile", protect, restrictTo("admin", "principal", "superadmin"), updateProfile);
router.get("/admins", protect, restrictTo("admin", "principal", "superadmin"), getAdmins);
router.post("/admins", protect, restrictTo("superadmin", "admin"), addAdmin);
router.delete("/admins/:id", protect, restrictTo("superadmin", "admin"), removeAdmin);
router.get("/academic-years", protect, getAcademicYears);
router.post("/academic-years", protect, restrictTo("admin", "principal", "superadmin"), createAcademicYear);
router.put("/academic-years/:id/set-current", protect, restrictTo("admin", "principal", "superadmin"), setCurrentYear);

module.exports = router;
