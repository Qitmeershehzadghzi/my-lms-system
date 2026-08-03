const express = require("express");
const router = express.Router();
const {
  listExams,
  createExam,
  updateExam,
  deleteExam,
  setPublished,
  resultsForStudent,
  forClass,
  saveMarks,
  updateResult,
  getMeritList,
} = require("../controllers/exam.controller");
const { protect } = require("../middlewares/auth.middleware");
const { restrictTo } = require("../middlewares/role.middleware");

router.get("/", protect, listExams);
router.post("/", protect, restrictTo("admin", "principal", "superadmin"), createExam);
router.put("/:id", protect, restrictTo("admin", "principal", "superadmin"), updateExam); // examApi.updateExam
router.delete("/:id", protect, restrictTo("admin", "principal", "superadmin"), deleteExam); // examApi.deleteExam
router.put("/:id/publish", protect, restrictTo("admin", "principal"), setPublished);
router.get("/results/for-student/:studentId", protect, resultsForStudent);
router.get("/results/for-class", protect, forClass);
router.post("/results", protect, restrictTo("teacher", "admin"), saveMarks);
router.put("/results/:id", protect, restrictTo("teacher", "admin", "principal"), updateResult); // examApi.updateResult
router.get("/merit-list", protect, restrictTo("admin", "principal", "superadmin"), getMeritList);

module.exports = router;
