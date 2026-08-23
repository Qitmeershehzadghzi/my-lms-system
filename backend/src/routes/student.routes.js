const express = require("express");
const router = express.Router();
const student = require("../controllers/student.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  createStudentSchema,
  updateStudentSchema,
  createParentSchema,
  resetPasswordSchema,
} = require("../validators/user.validator");

// Bulk import students via Excel / CSV parsed rows
router.post("/bulk-import", allowRoles("admin", "principal", "superadmin"), student.bulkImportStudents);

// Alias for campus-scoped creation (primary: POST /campuses/:campusId/students).
router.post("/", allowRoles("admin", "principal", "superadmin"), validate(createStudentSchema), student.createStudent);

router.get("/", allowRoles("admin", "principal", "teacher", "superadmin"), student.getStudents);
router.get("/in-class/:classId", allowRoles("admin", "principal", "teacher", "superadmin"), student.studentsInClass);
router.get("/:id", allowRoles("admin", "principal", "teacher", "student", "parent", "superadmin"), student.getStudentById);
router.get("/:id/id-card", allowRoles("admin", "principal", "teacher", "student", "parent", "superadmin"), student.getStudentIdCard);

router.put("/:id/reset-password", allowRoles("admin", "principal", "superadmin"), validate(resetPasswordSchema), student.resetStudentPassword);
router.put("/:id", allowRoles("admin", "principal", "superadmin"), validate(updateStudentSchema), student.updateStudent);
router.delete("/:id", allowRoles("admin", "principal", "superadmin"), student.deleteStudent);

// Link/create a parent for a student.
router.post("/:id/parents", allowRoles("admin", "principal", "superadmin"), validate(createParentSchema), student.createParentForStudent);

module.exports = router;
