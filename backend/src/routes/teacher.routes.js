const express = require("express");
const router = express.Router();
const { getUsers, getUserById, usersInClass, createUser, updateUser, deleteUser } = require("../controllers/user.controller");
const { classesForTeacher } = require("../controllers/class.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");
const { presetRole, presetBodyRole } = require("../middlewares/presetRole.middleware");

// teacherApi.listTeachers()
router.get("/", protect, presetRole("teacher"), getUsers);
// teacherApi.teachersForClass(classId)
router.get("/for-class/:classId", protect, presetRole("teacher"), usersInClass);
// classApi.classesForTeacher(teacherId) — also exposed here for convenience
router.get("/:teacherId/classes", protect, classesForTeacher);
// teacherApi.getTeacher(id)
router.get("/:id", protect, getUserById);

// Admin-panel teacherApi.createTeacher / updateTeacher / deleteTeacher —
// the panel forms never send `role`, so pin it via presetBodyRole before
// reusing the shared user.controller CRUD handlers.
router.post("/", protect, restrictTo("admin", "principal", "superadmin"), presetBodyRole("teacher"), createUser);
router.put("/:id", protect, restrictTo("admin", "principal", "superadmin"), updateUser);
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteUser);

module.exports = router;
