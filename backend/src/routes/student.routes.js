const express = require("express");
const router = express.Router();
const { getUsers, getUserById, usersInClass, createUser, updateUser, deleteUser } = require("../controllers/user.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");
const { presetRole, presetBodyRole } = require("../middlewares/presetRole.middleware");

// studentApi.listStudents()
router.get("/", protect, presetRole("student"), getUsers);
// studentApi.studentsInClass(classId)
router.get("/in-class/:classId", protect, presetRole("student"), usersInClass);
// studentApi.getStudent(id)
router.get("/:id", protect, getUserById);

// Admin-panel studentApi.createStudent / updateStudent / deleteStudent —
// the panel forms never send `role`, so pin it via presetBodyRole before
// reusing the shared user.controller CRUD handlers.
router.post("/", protect, restrictTo("admin", "principal", "superadmin"), presetBodyRole("student"), createUser);
router.put("/:id", protect, restrictTo("admin", "principal", "superadmin"), updateUser);
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteUser);

module.exports = router;
