const express = require("express");
const router = express.Router();
const examController = require("../controllers/exam.controller");
const { allowRoles } = require("../middlewares/role.middleware");

router.get("/", examController.getExams);
router.get("/schedules", examController.getExamSchedules);
router.get("/results", examController.getExamResults);
router.get("/my-results", examController.getMyExamResults);
router.get("/child-results/:studentId", examController.getChildExamResults);
router.get("/merit-list", examController.getMeritList);
router.get("/:id", examController.getExamById);

router.post("/", allowRoles("superadmin", "admin", "principal"), examController.createExam);
router.put("/:id", allowRoles("superadmin", "admin", "principal"), examController.updateExam);
router.delete("/:id", allowRoles("superadmin", "admin", "principal"), examController.deleteExam);

router.post("/schedules", allowRoles("superadmin", "admin", "principal"), examController.createExamSchedule);
router.post("/results", allowRoles("superadmin", "admin", "principal", "teacher"), examController.enterExamResults);

module.exports = router;
