const express = require("express");
const router = express.Router();
const { getUsers, getUserById, usersInClass } = require("../controllers/user.controller");
const { protect } = require("../middlewares/auth.middleware");
const { presetRole } = require("../middlewares/presetRole.middleware");

// studentApi.listStudents()
router.get("/", protect, presetRole("student"), getUsers);
// studentApi.studentsInClass(classId)
router.get("/in-class/:classId", protect, presetRole("student"), usersInClass);
// studentApi.getStudent(id)
router.get("/:id", protect, getUserById);

module.exports = router;
