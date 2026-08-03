const express = require("express");
const router = express.Router();
const { getUsers, getUserById, usersInClass } = require("../controllers/user.controller");
const { classesForTeacher } = require("../controllers/class.controller");
const { protect } = require("../middlewares/auth.middleware");
const { presetRole } = require("../middlewares/presetRole.middleware");

// teacherApi.listTeachers()
router.get("/", protect, presetRole("teacher"), getUsers);
// teacherApi.teachersForClass(classId)
router.get("/for-class/:classId", protect, presetRole("teacher"), usersInClass);
// classApi.classesForTeacher(teacherId) — also exposed here for convenience
router.get("/:teacherId/classes", protect, classesForTeacher);
// teacherApi.getTeacher(id)
router.get("/:id", protect, getUserById);

module.exports = router;
