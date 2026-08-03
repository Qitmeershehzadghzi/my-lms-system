const express = require("express");
const router = express.Router();
const { createSchool, getSchools, getSchoolById, updateSchool } = require("../controllers/school.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.post("/", protect, restrictTo("superadmin"), createSchool);
router.get("/", protect, restrictTo("superadmin"), getSchools);
router.get("/:id", protect, getSchoolById);
router.put("/:id", protect, restrictTo("superadmin", "admin", "principal"), updateSchool);

module.exports = router;
