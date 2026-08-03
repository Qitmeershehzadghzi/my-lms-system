const express = require("express");
const router = express.Router();
const {
  forClass,
  forStudent,
  forTeacher,
  postHomework,
  submitHomework,
  gradeSubmission,
  submissionsFor,
} = require("../controllers/homework.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/for-class/:classId", protect, forClass);
router.get("/for-student/:studentId", protect, forStudent);
router.get("/for-teacher/:teacherId", protect, forTeacher);
router.post("/", protect, restrictTo("teacher"), postHomework);
router.post("/:homeworkId/submit", protect, restrictTo("student"), submitHomework);
router.put("/:homeworkId/grade", protect, restrictTo("teacher"), gradeSubmission);
router.get("/:homeworkId/submissions", protect, restrictTo("teacher", "admin", "principal"), submissionsFor);

module.exports = router;
