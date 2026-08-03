const express = require("express");
const router = express.Router();
const {
  forClass,
  forTeacher,
  todayForClass,
  todayForTeacher,
  createEntry,
  updateEntry,
  deleteEntry,
} = require("../controllers/timetable.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/for-class/:classId", protect, forClass);
router.get("/for-teacher/:teacherId", protect, forTeacher);
router.get("/today/class/:classId", protect, todayForClass);
router.get("/today/teacher/:teacherId", protect, todayForTeacher);
router.post("/", protect, restrictTo("admin", "principal", "superadmin"), createEntry);
router.put("/:id", protect, restrictTo("admin", "principal", "superadmin"), updateEntry);
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteEntry);

module.exports = router;
