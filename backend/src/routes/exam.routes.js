const express = require("express");
const router = express.Router();
const {
  listExams,
  createExam,
  setPublished,
  resultsForStudent,
  forClass,
  saveMarks,
  getMeritList,
} = require("../controllers/exam.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/", protect, listExams);
router.post("/", protect, restrictTo("admin", "principal", "superadmin"), createExam);
router.put("/:id/publish", protect, restrictTo("admin", "principal"), setPublished);
router.get("/results/for-student/:studentId", protect, resultsForStudent);
router.get("/results/for-class", protect, forClass);
router.post("/results", protect, restrictTo("teacher", "admin"), saveMarks);
router.get("/merit-list", protect, restrictTo("admin", "principal", "superadmin"), getMeritList);

module.exports = router;
