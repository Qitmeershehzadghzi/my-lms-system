const express = require("express");
const router = express.Router();
const teacher = require("../controllers/teacher.controller");
const { allowRoles } = require("../middlewares/role.middleware");
const validate = require("../middlewares/validate.middleware");
const { createTeacherSchema, updateTeacherSchema, resetPasswordSchema, statusSchema } = require("../validators/user.validator");

// Bulk import teachers via Excel / CSV parsed rows
router.post("/bulk-import", allowRoles("admin", "principal", "superadmin"), teacher.bulkImportTeachers);

// Alias for campus-scoped creation (primary: POST /campuses/:campusId/teachers).
router.post("/", allowRoles("admin", "principal", "superadmin"), validate(createTeacherSchema), teacher.createTeacher);

router.get("/", allowRoles("admin", "principal", "teacher", "superadmin"), teacher.getTeachers);
router.get("/for-class/:classId", allowRoles("admin", "principal", "teacher", "student", "parent", "superadmin"), teacher.teachersForClass);
router.get("/:id/id-card", allowRoles("admin", "principal", "teacher", "superadmin"), teacher.getTeacherIdCard);
router.get("/:id", allowRoles("admin", "principal", "teacher", "superadmin"), teacher.getTeacherById);

router.put("/:id/status", allowRoles("admin", "principal", "superadmin"), validate(statusSchema), teacher.setTeacherStatus);
router.put("/:id/reset-password", allowRoles("admin", "principal", "superadmin"), validate(resetPasswordSchema), teacher.resetTeacherPassword);
router.put("/:id", allowRoles("admin", "principal", "superadmin"), validate(updateTeacherSchema), teacher.updateTeacher);
router.delete("/:id", allowRoles("admin", "principal", "superadmin"), teacher.deleteTeacher);

module.exports = router;
