const express = require("express");
const router = express.Router();
const homeworkController = require("../controllers/homework.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", homeworkController.getHomework);
router.post("/", allowRoles("superadmin", "admin", "principal", "teacher"), homeworkController.createHomework);
router.put("/:id", allowRoles("superadmin", "admin", "principal", "teacher"), homeworkController.updateHomework);
router.delete("/:id", allowRoles("superadmin", "admin", "principal", "teacher"), homeworkController.deleteHomework);

router.post("/:id/submit", allowRoles("student"), homeworkController.submitHomework);
router.get("/:id/submissions", allowRoles("superadmin", "admin", "principal", "teacher"), homeworkController.getSubmissions);
router.put("/submissions/:submissionId/grade", allowRoles("superadmin", "admin", "principal", "teacher"), homeworkController.gradeSubmission);

module.exports = router;
