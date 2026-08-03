const express = require("express");
const router = express.Router();
const {
  createClass,
  getClasses,
  getClassById,
  classesForTeacher,
  teacherForClass,
  getRoster,
  updateClass,
  deleteClass,
} = require("../controllers/class.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.post("/", protect, restrictTo("admin", "principal", "superadmin"), createClass);
router.get("/", protect, getClasses);
router.get("/:id", protect, getClassById);
router.get("/:id/roster", protect, getRoster);
router.get("/:id/teacher", protect, teacherForClass); // classApi.teacherFor(classId)
router.get("/for-teacher/:teacherId", protect, classesForTeacher);
router.put("/:id", protect, restrictTo("admin", "principal", "superadmin"), updateClass);
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteClass);

module.exports = router;
