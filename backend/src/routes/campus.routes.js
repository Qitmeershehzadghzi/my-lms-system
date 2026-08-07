const express = require("express");
const router = express.Router();
const { loadCampus } = require("../middlewares/campus.middleware");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const student = require("../controllers/student.controller");
const teacher = require("../controllers/teacher.controller");
const { createStudentSchema, createTeacherSchema } = require("../validators/user.validator");

// Campus-scoped creation — the campus is resolved and validated first.
router.post("/:campusId/students", loadCampus, allowRoles("admin", "principal", "superadmin"), validate(createStudentSchema), student.createStudent);
router.post("/:campusId/teachers", loadCampus, allowRoles("admin", "principal", "superadmin"), validate(createTeacherSchema), teacher.createTeacher);

module.exports = router;
